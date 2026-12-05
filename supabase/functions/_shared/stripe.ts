import { StripeRequestError } from "./payout-transfer.ts";

export async function stripe(path: string, params?: Record<string, string>, method = "POST", idempotencyKey?: string) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) throw new StripeRequestError("stripe_not_configured", false);
  try {
    const res = await fetch(`https://api.stripe.com/v1/${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
      body: method === "GET" ? undefined : new URLSearchParams(params ?? {}),
      signal: AbortSignal.timeout(20000),
    });
    const body = await res.json();
    if (!res.ok) throw new StripeRequestError(`stripe_${res.status}`, res.status >= 500 || res.status === 409 || res.status === 429);
    return body;
  } catch (error) {
    if (error instanceof StripeRequestError) throw error;
    throw new StripeRequestError("stripe_network_error", true);
  }
}
