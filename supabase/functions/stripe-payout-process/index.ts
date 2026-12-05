import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { stripe } from "../_shared/stripe.ts";
import { completeTransfer, minorAmount } from "../_shared/payout-transfer.ts";

// Sends a pending payout to the owner's connected Stripe account.
// Admin may process any pending payout; the owner may trigger it only when
// auto-payout is on and the amount is within the admin's limits.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const caller = await getCaller(req);
  if (!caller) return json({ error: "unauthorized" }, 401);
  let payoutId = "";
  try { payoutId = String((await req.json())?.payout_id ?? ""); } catch { /* */ }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payoutId)) return json({ error: "invalid_payout_id" }, 400);

  const db = admin();
  const [{ data: p, error: payoutError }, { data: s, error: settingsError }] = await Promise.all([
    db.from("payouts").select("*").eq("id", payoutId).maybeSingle(),
    db.from("payout_settings").select("*").eq("id", 1).single(),
  ]);
  if (payoutError || settingsError) return json({ error: "database_error" }, 503);
  if (!p) return json({ error: "not_found" }, 404);
  if (!caller.isAdmin && p.user_id !== caller.userId) return json({ error: "forbidden" }, 403);
  if (p.method !== "stripe") return json({ status: p.status, reason: "manual_payout" });
  if (p.status === "paid" || p.status === "failed") return json({ status: p.status });
  if (!Deno.env.get("STRIPE_SECRET_KEY")) return json({ status: p.status, reason: "stripe_not_configured" });
  if (!caller.isAdmin) {
    if (!s?.auto_enabled || Number(p.amount) > Number(s.max_auto_amount)) return json({ status: "pending", reason: "needs_review" });
  }
  if (p.status !== "pending" && p.status !== "processing") return json({ error: "not_pending" }, 409);
  // Stripe stores idempotency keys for at least 24 hours. Never replay older
  // ambiguous requests automatically; they require provider reconciliation.
  if (p.status === "processing" && Date.now() - Date.parse(p.updated_at) > 23 * 3600000) return json({ status: "processing", reason: "manual_reconciliation_required" });
  const currency = String(s?.currency ?? "usd").toLowerCase();
  const amount = minorAmount(Number(p.amount), currency);
  if (!/^[a-z]{3}$/.test(currency) || amount === null) return json({ error: "invalid_currency_amount" }, 400);

  const { data: acct } = await db.from("stripe_accounts").select("*").eq("user_id", p.user_id).maybeSingle();
  if (!acct?.payouts_enabled) return json({ status: p.status, reason: "no_payout_account" });

  // Claim the row atomically so the same payout is never sent twice.
  if (p.status === "pending") {
   const { data: claimed } = await db.from("payouts").update({ status: "processing", action_by: caller.userId, updated_at: new Date().toISOString() })
    .eq("id", payoutId).eq("status", "pending").select("id").maybeSingle();
  if (!claimed) return json({ error: "not_pending" }, 409);
  }
  const result = await completeTransfer(payoutId,
    (key) => stripe("transfers", {
      amount: String(amount),
      currency,
      destination: acct.stripe_account_id,
      "metadata[payout_id]": payoutId,
    }, "POST", key),
    async (status, transferId, reason) => {
      const { data, error } = await db.rpc("finalize_stripe_payout", { p_payout_id: payoutId, p_status: status, p_transfer_id: transferId, p_reason: reason });
      if (error) throw new Error("finalization_failed");
      return data;
    });
  return json(result);
});
