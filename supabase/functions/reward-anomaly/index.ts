import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";
import { admin, getCaller, json } from "../_shared/auth.ts";

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "findings"],
  properties: {
    summary: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "severity", "reason", "records"],
        properties: {
          title: { type: "string" },
          severity: { type: "string", enum: ["low", "medium", "high"] },
          reason: { type: "string" },
          records: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};

// Admin-only: analyses pasted reward records (or the latest stored ones) for unusual patterns.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller?.isAdmin) return json({ error: "forbidden" }, 403);
  let body: { records?: string; use_stored?: boolean } = {};
  try { body = await req.json(); } catch { /* */ }
  let records = typeof body.records === "string" ? body.records.trim() : "";
  if (records.length > 60000) return json({ error: "too_large" }, 400);
  let count = records ? records.split("\n").filter(Boolean).length : 0;
  if (!records && body.use_stored) {
    const { data } = await admin().from("ad_reward_transactions")
      .select("user_id,transaction_id,ad_type,ad_network,gross_value,reward_value,verification_status,credit_status,created_at")
      .order("created_at", { ascending: false }).limit(300);
    records = JSON.stringify(data ?? []);
    count = data?.length ?? 0;
  }
  if (!records) return json({ error: "no_records" }, 400);

  try {
    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "You audit rewarded-ad payout records for fraud and anomalies (bursts from one user, duplicate or sequential transaction ids, failed verifications, abnormal values, odd hours, reward not equal to 25% of gross). Reply in Arabic. Reference records by transaction id or line. If nothing is unusual, return an empty findings list and say so.",
      input: [{ role: "user", content: `Records:\n${records}` }],
      text: { format: { type: "json_schema", name: "anomaly_report", schema, strict: true } },
    });
    const text = (res as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> }).output
      ?.flatMap((o) => (o.type === "message" ? o.content ?? [] : []))
      .filter((c) => c.type === "output_text")
      .map((c) => c.text ?? "")
      .join("") ?? "";
    const parsed = JSON.parse(text || "{}");
    const { data: saved } = await admin().from("reward_anomaly_reports").insert({
      created_by: caller.userId, record_count: count, summary: parsed.summary, findings: parsed.findings ?? [],
    }).select("*").single();
    return json(saved);
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("gateway", e.code, e.httpStatus);
      const status = e.httpStatus === 402 ? 402 : e.httpStatus === 429 ? 429 : 502;
      return json({ error: e.code ?? "ai_error" }, status);
    }
    console.error("anomaly error", e);
    return json({ error: "internal_error" }, 500);
  }
});
