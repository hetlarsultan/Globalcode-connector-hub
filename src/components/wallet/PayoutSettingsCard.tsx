import { useEffect, useState } from "react";
import { Settings2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export function PayoutSettingsCard() {
  const [s, setS] = useState<{ auto_enabled: boolean; min_amount: number; max_auto_amount: number; currency: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.from("payout_settings").select("auto_enabled,min_amount,max_auto_amount,currency").eq("id", 1).single()
      .then(({ data }) => data && setS(data as never));
  }, []);
  if (!s) return null;
  const save = async () => {
    if (s.min_amount < 0 || s.max_auto_amount < 0) return toast.error("القيم يجب أن تكون موجبة");
    setBusy(true);
    const { error } = await supabase.from("payout_settings").update({ ...s, updated_at: new Date().toISOString() }).eq("id", 1);
    setBusy(false);
    error ? toast.error("تعذّر حفظ الإعدادات") : toast.success("تم حفظ إعدادات الصرف");
  };
  return (
    <section className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 font-semibold"><Settings2 className="h-4 w-4" /> إعدادات الصرف التلقائي</div>
      <div className="flex items-center justify-between">
        <Label>الصرف التلقائي عبر Stripe</Label>
        <Switch checked={s.auto_enabled} onCheckedChange={(v) => setS({ ...s, auto_enabled: v })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1"><Label className="text-xs">الحد الأدنى للسحب</Label>
          <Input type="number" min="0" value={s.min_amount} onChange={(e) => setS({ ...s, min_amount: Number(e.target.value) })} /></div>
        <div className="space-y-1"><Label className="text-xs">أقصى مبلغ يُصرف دون مراجعة</Label>
          <Input type="number" min="0" value={s.max_auto_amount} onChange={(e) => setS({ ...s, max_auto_amount: Number(e.target.value) })} /></div>
        <div className="space-y-1"><Label className="text-xs">العملة</Label>
          <Input value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value.toLowerCase().slice(0, 3) })} /></div>
      </div>
      <Button size="sm" onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}حفظ</Button>
      <p className="text-xs text-muted-foreground">التحويلات تُخصم من رصيد حساب Stripe الخاص بك، فتأكد من وجود رصيد كافٍ.</p>
    </section>
  );
}
