import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { stripe } from "../_shared/stripe.ts";

// Sends a pending payout to the owner's connected Stripe account.
// Admin may process any pending payout; the owner may trigger it only when
// auto-payout is on and the amount is within the admin's limits.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller) return json({ error: "unauthorized" }, 401);
  let payoutId = "";
  try { payoutId = String((await req.json())?.payout_id ?? ""); } catch { /* */ }
  if (!/^[0-9a-f-]{36}$/i.test(payoutId)) return json({ error: "invalid_payout_id" }, 400);

  const db = admin();
  const [{ data: p }, { data: s }] = await Promise.all([
    db.from("payouts").select("*").eq("id", payoutId).maybeSingle(),
    db.from("payout_settings").select("*").eq("id", 1).single(),
  ]);
  if (!p) return json({ error: "not_found" }, 404);
  if (!caller.isAdmin) {
    if (p.user_id !== caller.userId) return json({ error: "forbidden" }, 403);
    if (!s?.auto_enabled || Number(p.amount) > Number(s.max_auto_amount)) return json({ status: "pending", reason: "needs_review" });
  }
  if (p.status !== "pending") return json({ error: "not_pending" }, 409);

  const { data: acct } = await db.from("stripe_accounts").select("*").eq("user_id", p.user_id).maybeSingle();
  if (!acct?.payouts_enabled) return json({ status: "pending", reason: "no_payout_account" });

  // Claim the row atomically so the same payout is never sent twice.
   const { data: claimed } = await db.from("payouts").update({ status: "processing", method: "stripe", action_by: caller.userId, updated_at: new Date().toISOString() })
    .eq("id", payoutId).eq("status", "pending").select("id").maybeSingle();
  if (!claimed) return json({ error: "not_pending" }, 409);

  try {
    const t = await stripe("transfers", {
      amount: String(Math.round(Number(p.amount) * 100)),
      currency: s?.currency ?? "usd",
      destination: acct.stripe_account_id,
      "metadata[payout_id]": payoutId,
    }, "POST");
    await db.from("payouts").update({ status: "paid", stripe_transfer_id: t.id, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", payoutId);
    return json({ status: "paid" });
  } catch (e) {
    const reason = (e as Error).message.slice(0, 300);
    console.error("transfer failed", reason);
    // Return the money to the wallet.
    const { data: w } = await db.from("wallets").select("balance").eq("user_id", p.user_id).single();
    await db.from("wallets").update({ balance: Number(w?.balance ?? 0) + Number(p.amount), updated_at: new Date().toISOString() }).eq("user_id", p.user_id);
    await db.from("payouts").update({ status: "failed", failure_reason: reason, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", payoutId);
    return json({ status: "failed" });
  }
});
