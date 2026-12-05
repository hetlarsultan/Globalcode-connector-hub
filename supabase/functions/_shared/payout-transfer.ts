export class StripeRequestError extends Error {
  constructor(public readonly code: string, public readonly uncertain: boolean) {
    super(code);
  }
}

export function minorAmount(amount: number, currency: string): number | null {
  const zero = new Set(["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "vnd", "vuv", "xaf", "xof", "xpf"]);
  const three = new Set(["bhd", "jod", "kwd", "omr", "tnd"]);
  const factor = zero.has(currency) ? 1 : three.has(currency) ? 1000 : 100;
  const raw = amount * factor;
  const rounded = Math.round(raw);
  return Number.isFinite(amount) && amount > 0 && Number.isSafeInteger(rounded) && rounded > 0 && Math.abs(raw - rounded) < 0.000001 ? rounded : null;
}

export async function completeTransfer(
  payoutId: string,
  send: (idempotencyKey: string) => Promise<{ id: string }>,
  finalize: (status: "paid" | "failed", transferId: string | null, reason: string | null) => Promise<string>,
) {
  let transfer: { id: string };
  try {
    transfer = await send(`payout-${payoutId}`);
    if (!/^tr_[A-Za-z0-9]+$/.test(transfer.id ?? "")) throw new StripeRequestError("invalid_transfer_response", true);
  } catch (error) {
    // A timeout/server error may occur AFTER Stripe committed the transfer.
    // Never refund on an ambiguous outcome; retry with the same key instead.
    if (!(error instanceof StripeRequestError) || error.uncertain) return { status: "processing", reason: "verification_pending" };
    try {
      const status = await finalize("failed", null, error.code);
      return { status };
    } catch {
      return { status: "processing", reason: "reconciliation_pending" };
    }
  }
  try {
    return { status: await finalize("paid", transfer.id, null) };
  } catch {
    return { status: "processing", reason: "reconciliation_pending" };
  }
}

const allowedOrigins = new Set([
  "https://script-pair-spark.lovable.app",
  "https://id-preview--466d61a2-a820-49a9-b20e-a5b0090c25e5.lovable.app",
  "http://localhost:8080",
]);
export function safeStripeReturnUrl(value: unknown, origin: string | null): string | null {
  if (typeof value !== "string" || !origin || !allowedOrigins.has(origin)) return null;
  try {
    const url = new URL(value);
    return url.origin === origin && url.pathname === "/wallet" && !url.username && !url.password && !url.search && !url.hash ? url.toString() : null;
  } catch { return null; }
}