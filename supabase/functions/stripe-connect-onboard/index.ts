import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { stripe } from "../_shared/stripe.ts";

// Signed-in user: GET = refresh status, POST = create/resume Express onboarding link.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller) return json({ error: "unauthorized" }, 401);
  if (!Deno.env.get("STRIPE_SECRET_KEY")) return json({ error: "stripe_not_configured" }, 400);
  const db = admin();
  try {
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
    const link = await stripe("account_links", {
      account: acct!.stripe_account_id,
      refresh_url: ru.toString(),
      return_url: ru.toString(),
      type: "account_onboarding",
    });
    return json({ url: link.url });
  } catch (e) {
    console.error("stripe onboard error", (e as Error).message);
    return json({ error: "stripe_error" }, 502);
  }
});
