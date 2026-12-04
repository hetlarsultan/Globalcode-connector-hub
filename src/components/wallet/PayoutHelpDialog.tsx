import { useState } from "react";
import { Loader2, MessageCircleQuestion } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { payoutStatus } from "@/lib/payout-status";

export function PayoutHelpDialog({ payout, onClose }: { payout: { id: string; status: string; amount: number }; onClose: () => void }) {
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const explain = async () => {
    if (busy || problem.trim().length < 3) return;
    setBusy(true); setAnswer(""); setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("سجّل الدخول مجددًا لإكمال طلب المساعدة.");
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/payout-help`, {
        method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ payout_id: payout.id, problem: problem.trim() }),
      });
      if (!response.ok || !response.body) throw new Error(response.status === 404 ? "الطلب غير متاح لحسابك." : response.status === 401 ? "سجّل الدخول مجددًا." : "تعذّر فتح المساعدة. لم تتغير حالة طلبك.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "", done = false;
      const accept = (line: string) => {
        if (!line.trim()) return;
        const part: { text?: string; done?: boolean; error?: string } = JSON.parse(line);
        if (part.error) throw new Error(part.error);
        if (part.text) setAnswer((old) => old + part.text);
        if (part.done) done = true;
      };
      try {
        while (true) {
          const chunk = await reader.read();
          buffer += decoder.decode(chunk.value, { stream: !chunk.done });
          let newline = buffer.indexOf("\n");
          while (newline >= 0) {
            accept(buffer.slice(0, newline)); buffer = buffer.slice(newline + 1); newline = buffer.indexOf("\n");
          }
          if (chunk.done) break;
        }
        accept(buffer);
        if (!done) throw new Error("انقطع الشرح؛ احتفظنا بالجزء الذي وصل. لم تتغير حالة طلبك.");
      } finally { reader.releaseLock(); }
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّر إكمال الشرح."); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent dir="rtl" className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><MessageCircleQuestion className="h-5 w-5" /> مساعدة بشأن طلب السحب</DialogTitle></DialogHeader>
      <div className="flex flex-wrap justify-between gap-2 text-sm"><span>المبلغ: {Number(payout.amount).toFixed(4)}</span><span>{payoutStatus(payout.status).label}</span></div>
      <div className="space-y-2"><Label htmlFor="payout-problem">ما المشكلة التي تواجهها؟</Label><Textarea id="payout-problem" value={problem} disabled={busy} maxLength={2000} onChange={(e) => setProblem(e.target.value)} placeholder="طلب السحب قيد المراجعة ولم يصلني المبلغ..." /></div>
      <p className="text-xs text-muted-foreground">لا تكتب كلمات مرور أو بيانات حساب بنكي. يُرسل وصفك وحالة الطلب لخدمة الذكاء الاصطناعي، ولا يُحفظ الوصف في سجل التدقيق.</p>
      <Button onClick={explain} disabled={busy || problem.trim().length < 3} aria-busy={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircleQuestion className="h-4 w-4" />}{busy ? "جارٍ شرح الحالة" : "شرح الحالة والخطوات التالية"}</Button>
      {answer && <div aria-live="polite" className="whitespace-pre-wrap break-words border-t pt-3 text-sm leading-7">{answer}</div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </DialogContent>
  </Dialog>;
}