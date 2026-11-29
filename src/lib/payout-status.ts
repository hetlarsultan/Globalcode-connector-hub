export const PAYOUT_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "قيد المراجعة", className: "bg-amber-500/15 text-amber-700" },
  processing: { label: "جارٍ التحويل", className: "bg-sky-500/15 text-sky-700" },
  paid: { label: "تم التحويل", className: "bg-emerald-500/15 text-emerald-700" },
  failed: { label: "فشل (أُعيد المبلغ)", className: "bg-destructive/15 text-destructive" },
  rejected: { label: "مرفوض", className: "bg-muted text-muted-foreground" },
};
export const payoutStatus = (s: string) => PAYOUT_STATUS[s] ?? { label: s, className: "bg-muted text-muted-foreground" };
