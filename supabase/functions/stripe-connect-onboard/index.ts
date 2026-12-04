import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { stripe } from "../_shared/stripe.ts";

// Signed-in user: GET = refresh status, POST = create/resume Express onboarding link.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller) return json({ error: "unauthorized" }, 401);
  const db = admin();
  const record = async (event_name: string) => {
    const { error } = await db.from("payout_events").insert({ user_id: caller.userId, event_name });
    if (error) throw new Error("event_record_failed");
  };
  try {
    if (req.method !== "GET" && req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    if (req.method === "POST") await record("stripe_link_started");
    if (!Deno.env.get("STRIPE_SECRET_KEY")) {
      if (req.method === "POST") await record("stripe_link_failed");
      return json({ error: "stripe_not_configured" }, 400);
    }
    let { data: acct } = await db.from("stripe_accounts").select("*").eq("user_id", caller.userId).maybeSingle();
    if (req.method === "GET") {
      if (!acct) return json({ connected: false, payouts_enabled: false });
      const a = await stripe(`accounts/${acct.stripe_account_id}`, undefined, "GET");
      const enabled = !!a.payouts_enabled && !!a.capabilities?.transfers && a.capabilities.transfers === "active";
      await db.from("stripe_accounts").update({ payouts_enabled: enabled, updated_at: new Date().toISOString() }).eq("user_id", caller.userId);
      return json({ connected: true, payouts_enabled: enabled });
    }
    let returnUrl = "";
    try { returnUrl = String((await req.json())?.return_url ?? ""); } catch { /* */ }
    const ru = new URL(returnUrl);
    if (ru.protocol !== "https:" && ru.hostname !== "localhost") return json({ error: "invalid_return_url" }, 400);
    if (!acct) {
      const a = await stripe("accounts", {
        type: "express",
        "capabilities[transfers][requested]": "true",
        "metadata[user_id]": caller.userId,
      });
      await db.from("stripe_accounts").insert({ user_id: caller.userId, stripe_account_id: a.id });
      acct = { stripe_account_id: a.id } as typeof acct;
    }
    if (!acct) return json({ error: "account_not_created" }, 502);
    const link = await stripe("account_links", {
      account: acct.stripe_account_id,
      refresh_url: ru.toString(),
      return_url: ru.toString(),
      type: "account_onboarding",
    });
    await record("stripe_link_opened");
    return json({ url: link.url });
  } catch (e) {
    if (req.method === "POST") await record("stripe_link_failed").catch(() => console.error("stripe event write failed"));
    console.error("stripe onboard error", (e as Error).message);
    return json({ error: "stripe_error" }, 502);
  }
});
