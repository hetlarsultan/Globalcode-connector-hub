import { describe, expect, it } from "vitest";
import { countPayoutEvents } from "@/lib/payout-activity";
import { canExplainPayout, safePayoutContext } from "../../supabase/functions/payout-help/policy";

describe("payout assistance permissions and privacy", () => {
  it("allows only the request owner, including when another caller is admin", () => {
    expect(canExplainPayout("owner", "owner")).toBe(true);
    expect(canExplainPayout("owner", "admin")).toBe(false);
  });
  it("excludes bank details and raw Stripe failures from the model context", () => {
    const p = { status: "pending", amount: 12, method: "bank account 123", created_at: "2026-12-04", processed_at: null, account_details: "private", failure_reason: "secret" };
    expect(safePayoutContext(p)).toEqual({ status: "pending", amount: 12, method: "manual", created_at: "2026-12-04", processed_at: null });
  });
});
describe("payout analytics", () => {
  it("counts Stripe transfer successes separately from manual approval", () => {
    expect(countPayoutEvents([{ event_name: "transfer_succeeded", metadata: { method: "stripe" } }, { event_name: "transfer_succeeded", metadata: { method: "manual" } }, { event_name: "transfer_failed", metadata: { method: "stripe" } }], "transfer_succeeded", true)).toBe(1);
  });
});