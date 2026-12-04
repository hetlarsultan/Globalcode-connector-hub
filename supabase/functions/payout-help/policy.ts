export function canExplainPayout(ownerId: string, callerId: string) {
  return ownerId === callerId;
}

export function safePayoutContext(payout: { status: string; amount: number; method: string; created_at: string; processed_at: string | null }) {
  return {
    status: payout.status, amount: payout.amount, method: payout.method === "stripe" ? "stripe" : "manual",
    created_at: payout.created_at, processed_at: payout.processed_at,
  };
}