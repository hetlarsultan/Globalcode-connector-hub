import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { activityLabels, countPayoutEvents } from "@/lib/payout-activity";

export function PayoutActivityPanel() {
  const [audit, setAudit] = useState<Tables<"payout_audit_logs">[]>([]);
  const [events, setEvents] = useState<Tables<"payout_events">[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("audit");
  const load = useCallback(async () => {
    setBusy(true); setError("");
    const [a, e] = await Promise.all([
      supabase.from("payout_audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("payout_events").select("*").order("created_at", { ascending: false }).limit(500),
    ]);
    if (a.error || e.error) setError("تعذّر تحميل سجل التدقيق والأحداث.");
    else { setAudit(a.data ?? []); setEvents(e.data ?? []); }
    setBusy(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const metrics = [
    ["محاولات الربط", countPayoutEvents(events, "stripe_link_started")],
    ["طلبات السحب", countPayoutEvents(events, "payout_requested")],
    ["بدء تحويل Stripe", countPayoutEvents(events, "transfer_started", true)],
    ["نجاح تحويل Stripe", countPayoutEvents(events, "transfer_succeeded", true)],
    ["فشل تحويل Stripe", countPayoutEvents(events, "transfer_failed", true)],
  ];
  return <section className="space-y-4 border-t pt-5">
    <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5" /> التدقيق وتحليلات السحب</h2><Button size="icon" variant="ghost" aria-label="تحديث سجل السحب" title="تحديث سجل السحب" onClick={load} disabled={busy}><RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /></Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Tabs value={tab} onValueChange={setTab} dir="rtl">
      <TabsList><TabsTrigger value="audit">سجل التدقيق</TabsTrigger><TabsTrigger value="events">الأحداث والتحليلات</TabsTrigger></TabsList>
      <TabsContent value="audit" className="space-y-3">
        {!audit.length && <p className="text-sm text-muted-foreground">لا توجد إجراءات مسجلة بعد.</p>}
        {audit.map((a) => <article key={a.id} className="space-y-2 rounded-md border bg-card p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><strong>{activityLabels[a.action] ?? a.action}</strong><time className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString("ar")}</time></div>
          <p className="break-all text-xs text-muted-foreground">المنفّذ: {a.actor_id ?? "خدمة النظام"}{a.payout_id && ` · الطلب: ${a.payout_id}`}{a.subject_user_id && ` · صاحب الطلب: ${a.subject_user_id}`}</p>
          <details><summary className="cursor-pointer text-primary">القيم السابقة والجديدة</summary><div className="mt-2 grid gap-2 sm:grid-cols-2"><div><p>قبل</p><pre dir="ltr" className="whitespace-pre-wrap break-all bg-muted p-2 text-xs">{JSON.stringify(a.before_data, null, 2)}</pre></div><div><p>بعد</p><pre dir="ltr" className="whitespace-pre-wrap break-all bg-muted p-2 text-xs">{JSON.stringify(a.after_data, null, 2)}</pre></div></div></details>
        </article>)}
      </TabsContent>
      <TabsContent value="events" className="space-y-3">
        <p className="text-xs text-muted-foreground">آخر {events.length} حدث مسجل، بحد أقصى 500 حدث. يبدأ التتبع من تاريخ تفعيله.</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{metrics.map(([name, value]) => <div key={name} className="border-b py-2"><dt className="text-xs text-muted-foreground">{name}</dt><dd className="text-2xl font-semibold tabular-nums">{value}</dd></div>)}</dl>
        {!events.length && <p className="text-sm text-muted-foreground">لا توجد أحداث سحب بعد.</p>}
        <div className="max-h-96 overflow-y-auto divide-y">{events.map((e) => <div key={e.id} className="space-y-1 py-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><span>{activityLabels[e.event_name] ?? e.event_name}</span><time className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("ar")}</time></div><p className="break-all text-xs text-muted-foreground">المستخدم: {e.user_id}{e.payout_id && ` · الطلب: ${e.payout_id}`}</p></div>)}</div>
      </TabsContent>
    </Tabs>}
  </section>;
}