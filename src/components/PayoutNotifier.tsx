import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Notifies the signed-in user when one of their payouts is transferred or fails. */
export function PayoutNotifier() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`payouts-${user.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "payouts", filter: `user_id=eq.${user.id}` }, (p) => {
        const n = p.new as { status: string; amount: number };
        const o = p.old as { status?: string };
        if (n.status === o.status) return;
        if (n.status === "paid") toast.success("تم تحويل أرباحك بنجاح", { description: `المبلغ: ${Number(n.amount).toFixed(2)}` });
        if (n.status === "failed") toast.error("فشل تحويل طلب السحب، وأُعيد المبلغ إلى محفظتك");
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);
  return null;
}
