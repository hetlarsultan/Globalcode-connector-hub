import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { ADMOB_PROVIDER, getAdmobAccessToken } from "../_shared/google.ts";

const FORMAT_TO_TYPE: Record<string, string> = {
  REWARDED: "rewarded_video",
  REWARDED_INTERSTITIAL: "rewarded_interstitial",
  INTERSTITIAL: "interstitial",
  BANNER: "banner",
  APP_OPEN: "app_open",
  NATIVE: "native",
};

// Admin-only. GET = connection status. POST = pull ad units + average earnings per impression from AdMob.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller?.isAdmin) return json({ error: "forbidden" }, 403);
  const db = admin();
  const { data: row } = await db.from("integration_tokens").select("account_id,updated_at,refresh_token").eq("provider", ADMOB_PROVIDER).maybeSingle();
  const configured = !!Deno.env.get("GOOGLE_CLIENT_ID") && !!Deno.env.get("GOOGLE_CLIENT_SECRET");
  if (req.method === "GET") {
    return json({ configured, connected: !!row?.refresh_token, account_id: row?.account_id ?? null, updated_at: row?.updated_at ?? null });
  }
  if (req.method === "DELETE") {
    await db.from("integration_tokens").delete().eq("provider", ADMOB_PROVIDER);
    return json({ ok: true });
  }

  const token = await getAdmobAccessToken();
  if (!token) return json({ error: "not_connected" }, 400);
  const g = async (path: string, init?: RequestInit) => {
    const r = await fetch(`https://admob.googleapis.com/v1/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    const body = await r.json();
    if (!r.ok) throw new Error(body?.error?.message ?? `AdMob ${r.status}`);
    return body;
  };

  try {
    const accounts = await g("accounts");
    const account = accounts.account?.[0];
    if (!account) return json({ error: "no_admob_account" }, 400);
    const units = (await g(`${account.name}/adUnits?pageSize=100`)).adUnits ?? [];
    const apps = (await g(`${account.name}/apps?pageSize=100`)).apps ?? [];
    const appId = apps[0]?.appApprovalState !== undefined || apps[0] ? apps[0]?.appId ?? null : null;

    // Earnings per impression by ad unit over the last 30 days.
    const end = new Date(); const start = new Date(Date.now() - 30 * 86400_000);
    const d = (x: Date) => ({ year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() });
    const valueByUnit: Record<string, number> = {};
    try {
      const rep = await g(`${account.name}/networkReport:generate`, {
        method: "POST",
        body: JSON.stringify({ reportSpec: { dateRange: { startDate: d(start), endDate: d(end) }, dimensions: ["AD_UNIT"], metrics: ["ESTIMATED_EARNINGS", "IMPRESSIONS"] } }),
      });
      for (const item of Array.isArray(rep) ? rep : []) {
        const r = item.row; if (!r) continue;
        const unit = r.dimensionValues?.AD_UNIT?.value;
        const micros = Number(r.metricValues?.ESTIMATED_EARNINGS?.microsValue ?? 0);
        const imps = Number(r.metricValues?.IMPRESSIONS?.integerValue ?? 0);
        if (unit && imps > 0) valueByUnit[unit] = micros / 1e6 / imps;
      }
    } catch (e) { console.error("report failed", (e as Error).message); }

    const client = `ca-${account.publisherId}`;
    const updated: string[] = [];
    for (const unit of units) {
      const type = FORMAT_TO_TYPE[unit.adFormat] ?? unit.adFormat?.toLowerCase();
      if (!type) continue;
      const patch: Record<string, unknown> = { ad_unit_id: unit.adUnitId, ad_client: client, updated_at: new Date().toISOString() };
      if (appId) patch.ad_app_id = appId;
      const value = valueByUnit[unit.adUnitId];
      if (value && value > 0) patch.gross_value = Number(value.toFixed(6));
      const { data: existing } = await db.from("ad_placements").select("id").eq("ad_type", type).maybeSingle();
      if (existing) await db.from("ad_placements").update(patch).eq("id", existing.id);
      else await db.from("ad_placements").insert({ ...patch, ad_type: type, label: unit.displayName ?? type, reward_rate: 0.25, is_active: false });
      updated.push(type);
    }
    await db.from("integration_tokens").update({ account_id: account.publisherId, updated_at: new Date().toISOString() }).eq("provider", ADMOB_PROVIDER);
    return json({ ok: true, account: account.publisherId, units: units.length, updated });
  } catch (e) {
    console.error("admob sync error", (e as Error).message);
    return json({ error: "sync_failed", detail: (e as Error).message }, 502);
  }
});
