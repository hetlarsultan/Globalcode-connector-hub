export const activityLabels: Record<string, string> = {
  settings_updated: "تعديل إعدادات الصرف",
  stripe_link_started: "بدء ربط Stripe",
  stripe_link_opened: "فتح توثيق Stripe",
  stripe_link_failed: "تعذّر ربط Stripe",
  stripe_account_linked: "إنشاء حساب Stripe متصل",
  stripe_account_ready: "تفعيل حساب الاستلام",
  payout_requested: "إنشاء طلب سحب",
  transfer_started: "بدء التحويل",
  transfer_succeeded: "نجاح الصرف",
  transfer_failed: "فشل التحويل",
  payout_rejected: "رفض طلب السحب",
  payout_status_changed: "تغيير حالة الطلب",
};

export function countPayoutEvents(events: { event_name: string; metadata: unknown }[], name: string, stripeOnly = false) {
  return events.filter((e) => e.event_name === name && (!stripeOnly || (typeof e.metadata === "object" && e.metadata !== null && "method" in e.metadata && e.metadata.method === "stripe"))).length;
}