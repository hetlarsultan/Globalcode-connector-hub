import { useEffect, useState } from "react";
import { CreditCard, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function StripePayoutCard() {
  const [state, setState] = useState<{ connected: boolean; payouts_enabled: boolean; unavailable?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.functions.invoke("stripe-connect-onboard", { method: "GET" }).then(({ data, error }) => {
      if (error || data?.error) setState({ connected: false, payouts_enabled: false, unavailable: true });
      else setState(data);
    });
  }, []);

  const connect = async () => {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("stripe-connect-onboard", {
      body: { return_url: `${window.location.origin}/wallet` },
    });
    setBusy(false);
    if (error || !data?.url) return toast.error("تعذّر فتح ربط حساب الاستلام حاليًا");
    window.location.href = data.url;
  };

  return (
    <section className="rounded-xl border bg-card p-4 space-y-2">
      <div className="flex items-center gap-2 font-semibold"><CreditCard className="h-4 w-4" /> حساب الاستلام (Stripe)</div>
      {!state ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : state.unavailable ? (
        <p className="text-sm text-muted-foreground">الصرف عبر Stripe غير مفعّل بعد من إدارة التطبيق.</p>
      ) : state.payouts_enabled ? (
        <p className="flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" /> حسابك جاهز لاستلام التحويلات تلقائيًا.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {state.connected ? "أكمل توثيق حسابك عند Stripe لتفعيل الاستلام." : "اربط حسابك لتصلك طلبات السحب مباشرة إلى حسابك البنكي."}
          </p>
          <Button size="sm" onClick={connect} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {state.connected ? "إكمال التوثيق" : "ربط حساب الاستلام"}
          </Button>
        </>
      )}
    </section>
  );
}
