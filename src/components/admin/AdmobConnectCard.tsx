import { useCallback, useEffect, useState } from "react";
import { Link2, Loader2, RefreshCw, Unlink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Status { configured: boolean; connected: boolean; account_id: string | null; updated_at: string | null }

export function AdmobConnectCard({ onSynced }: { onSynced: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const sync = useCallback(async (silent = false) => {
    setBusy("sync");
    const { data, error } = await supabase.functions.invoke("admob-sync", { method: "POST" });
    setBusy(null);
    if (error || data?.error) { if (!silent) toast.error("تعذّرت المزامنة مع AdMob"); return; }
    if (!silent) toast.success(`تمت مزامنة ${data.units} وحدة إعلانية من AdMob`);
    onSynced();
  }, [onSynced]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const flag = params.get("admob");
    if (flag) {
      window.history.replaceState({}, "", window.location.pathname);
      flag === "connected" ? toast.success("تم ربط حساب AdMob") : toast.error("لم يكتمل ربط حساب AdMob");
    }
    supabase.functions.invoke("admob-sync", { method: "GET" }).then(({ data }) => {
      if (!data || data.error) return;
      setStatus(data);
      // Auto-sync when connected and last sync is older than an hour (or right after connecting).
      const stale = !data.updated_at || Date.now() - new Date(data.updated_at).getTime() > 3600_000;
      if (data.connected && (stale || flag === "connected")) void sync(flag !== "connected");
    });
  }, [sync]);

  const connect = async () => {
    setBusy("connect");
    const { data, error } = await supabase.functions.invoke("admob-oauth-start", {
      body: { return_to: `${window.location.origin}/admin/ads` },
    });
    setBusy(null);
    if (error || !data?.url) return toast.error("تعذّر بدء الربط مع جوجل");
    window.location.href = data.url;
  };

  const disconnect = async () => {
    setBusy("off");
    await supabase.functions.invoke("admob-sync", { method: "DELETE" });
    setBusy(null);
    setStatus((s) => s && { ...s, connected: false, account_id: null });
    toast.success("تم فصل حساب AdMob");
  };

  if (!status) return null;
  return (
    <section className="rounded-xl border bg-card p-4 space-y-2">
      <div className="font-semibold">ربط حساب AdMob</div>
      {!status.configured ? (
        <p className="text-sm text-muted-foreground">مفاتيح جوجل غير مضافة بعد.</p>
      ) : status.connected ? (
        <>
          <p className="text-sm text-muted-foreground">
            مربوط{status.account_id ? ` (${status.account_id})` : ""} — تُجلب الوحدات وقيمة الربح لكل ظهور تلقائيًا كل ساعة عند فتح الصفحة.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => sync()} disabled={!!busy}>
              {busy === "sync" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} مزامنة الآن
            </Button>
            <Button size="sm" variant="outline" onClick={disconnect} disabled={!!busy}><Unlink className="h-4 w-4" /> فصل</Button>
          </div>
        </>
      ) : (
        <Button size="sm" onClick={connect} disabled={!!busy}>
          {busy === "connect" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} ربط حساب AdMob بجوجل
        </Button>
      )}
    </section>
  );
}
