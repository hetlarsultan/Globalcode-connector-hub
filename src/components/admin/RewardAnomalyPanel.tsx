import { useEffect, useState } from "react";
import { Loader2, Sparkles, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface Finding { title: string; severity: "low" | "medium" | "high"; reason: string; records: string[] }
interface Report { id: string; summary: string | null; findings: Finding[]; record_count: number; created_at: string }

const SEV: Record<string, string> = { high: "text-destructive", medium: "text-amber-600", low: "text-muted-foreground" };
const SEV_LABEL: Record<string, string> = { high: "عالية", medium: "متوسطة", low: "منخفضة" };

export function RewardAnomalyPanel() {
  const [records, setRecords] = useState("");
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    supabase.from("reward_anomaly_reports").select("id,summary,findings,record_count,created_at")
      .order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setReports((data ?? []) as unknown as Report[]));
  }, []);

  const analyse = async (useStored: boolean) => {
    if (!useStored && records.trim().length < 5) return toast.error("ألصق سجلات العمليات أولًا");
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("reward-anomaly", {
      body: useStored ? { use_stored: true } : { records },
    });
    setBusy(false);
    if (error || data?.error) {
      const code = data?.error;
      return toast.error(code === "too_large" ? "السجلات كبيرة جدًا" : "تعذّر التحليل الآن، حاول لاحقًا");
    }
    setReports((r) => [data as Report, ...r].slice(0, 5));
    toast.success("اكتمل التحليل");
  };

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4" /> كشف العمليات غير المعتادة</div>
      <Textarea rows={5} dir="ltr" value={records} onChange={(e) => setRecords(e.target.value)}
        placeholder="user_id, transaction_id, ad_type, gross_value, reward_value, status, time — سطر لكل عملية" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => analyse(false)} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} حلّل السجلات المدخلة
        </Button>
        <Button size="sm" variant="outline" onClick={() => analyse(true)} disabled={busy}>حلّل آخر 300 عملية مسجلة</Button>
      </div>
      {reports.map((r) => (
        <div key={r.id} className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("ar")} · {r.record_count} عملية</div>
          {r.summary && <p>{r.summary}</p>}
          {r.findings.length === 0 && <p className="text-emerald-700">لا توجد أنماط غير معتادة.</p>}
          {r.findings.map((f, i) => (
            <div key={i} className="rounded-md bg-muted/50 p-2">
              <div className={`flex items-center gap-1.5 font-medium ${SEV[f.severity]}`}>
                <AlertTriangle className="h-3.5 w-3.5" /> {f.title} · خطورة {SEV_LABEL[f.severity]}
              </div>
              <p className="text-muted-foreground">{f.reason}</p>
              {f.records.length > 0 && <p dir="ltr" className="break-all text-xs text-muted-foreground">{f.records.join(", ")}</p>}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
