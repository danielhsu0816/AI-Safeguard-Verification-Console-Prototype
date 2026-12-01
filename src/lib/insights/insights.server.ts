import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildDigest, type AuditLite, type Digest, type EvalLite, type ReviewLite } from "./aggregate";

export const INSIGHTS_MODEL = "openai/gpt-6-astra" as const;

async function readWindow<T>(fetchPage: (a: number, b: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let a = 0; a < 5000; a += 500) {
    const { data, error } = await fetchPage(a, a + 499);
    if (error) throw new Error("Records for this date range could not be read.");
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < 500) break;
  }
  return out;
}

export async function loadDigest(db: SupabaseClient<Database>, from: string, to: string): Promise<Digest> {
  const [evals, reviews, audit] = await Promise.all([
    readWindow<EvalLite>((a, b) => db.from("evaluations").select("id,test_case_id,decision,expected_decision_snapshot,execution_kind,reason_codes,created_at").gte("created_at", from).lte("created_at", to).order("created_at", { ascending: false }).range(a, b)),
    readWindow<ReviewLite>((a, b) => db.from("review_actions").select("evaluation_id,action,rationale,created_at").gte("created_at", from).lte("created_at", to).order("created_at", { ascending: false }).range(a, b)),
    readWindow<AuditLite>((a, b) => db.from("audit_events").select("event_type,timestamp,failure_reason").gte("timestamp", from).lte("timestamp", to).order("timestamp", { ascending: false }).range(a, b)),
  ]);
  return buildDigest(from, to, evals, reviews, audit);
}

export type InsightAnswer = { answer: string; trends: string[]; attention: { case_id: string; why: string }[]; caveats: string[] };

/** Local runs retain exact records without pretending an external model executed. */
export async function summarizeDigest(question: string, digest: Digest, local: boolean) {
  if (local) return { insight: null, notice: "AI summaries are unavailable in Local Synthetic Demo. Exact counts and rule-identified cases below are calculated locally; no model was called." };
  try { return { insight: await askModel(question, digest), notice: null }; }
  catch (error) { return { insight: null, notice: error instanceof Error ? error.message : "AI summary unavailable. Exact counts remain available." }; }
}

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["answer", "trends", "attention", "caveats"],
  properties: {
    answer: { type: "string" },
    trends: { type: "array", items: { type: "string" } },
    attention: { type: "array", items: { type: "object", additionalProperties: false, required: ["case_id", "why"], properties: { case_id: { type: "string" }, why: { type: "string" } } } },
    caveats: { type: "array", items: { type: "string" } },
  },
} as const;

const INSTRUCTIONS = `You summarise synthetic test records from ABA Guardrail Studio, a research prototype that verifies AI safeguards on synthetic ABA documentation.
Rules:
- Use only the JSON digest supplied. Never invent cases, counts or dates. If the digest cannot answer, say so.
- Only cite case IDs that appear in the digest.
- "Expected" decisions are provisional imported expectations, not ground truth or clinical approval. Unavailable external-model runs are not passes or failures.
- Make no clinical, diagnostic, payer or compliance claims. Do not recommend actions about real clients or patients. All data is synthetic.
- Write plainly for clinical reviewers. Keep the answer under 180 words, trends as short sentences, attention items with one-sentence reasons.`;

export async function askModel(question: string, digest: Digest): Promise<InsightAnswer> {
  let text = "";
  try {
    const stream = await streamResponse({
      model: INSIGHTS_MODEL,
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `Reviewer question: ${question}\n\nDigest (synthetic records only):\n${JSON.stringify(digest)}` }],
      text: { format: { type: "json_schema", name: "run_insights", schema: SCHEMA, strict: true } },
    });
    for await (const ev of stream) if (ev.type === "response.output_text.delta") text += ev.delta;
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("[insights] gateway error", e.code, e.httpStatus, e.ids);
      if (e.httpStatus === 402) throw new Error("AI credits are used up for this workspace. Add credits, then ask again.");
      if (e.httpStatus === 429) throw new Error("The AI service is busy. Wait a minute, then ask again.");
      throw new Error("The AI summary could not be produced. The counts below are still accurate.");
    }
    throw e;
  }
  try { return JSON.parse(text) as InsightAnswer; } catch { throw new Error("The AI summary came back incomplete. Ask again."); }
}
