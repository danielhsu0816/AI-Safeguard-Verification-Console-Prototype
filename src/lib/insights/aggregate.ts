// Pure, testable digest of stored synthetic records for the Run Insights page.
export type EvalLite = { id: string; test_case_id: string | null; decision: string; expected_decision_snapshot: string | null; execution_kind: string; reason_codes: string[]; created_at: string };
export type ReviewLite = { evaluation_id: string; action: string; rationale: string; created_at: string };
export type AuditLite = { event_type: string; timestamp: string; failure_reason: string | null };

export type AttentionCase = { case_id: string; reasons: string[] };
export type Digest = {
  window: { from: string; to: string };
  totals: { evaluations: number; reviews: number; audit_events: number; assessable: number; expected_matches: number; expected_mismatches: number; unavailable: number };
  by_day: { day: string; runs: number; mismatches: number }[];
  by_decision: Record<string, number>;
  by_execution_kind: Record<string, number>;
  review_actions: Record<string, number>;
  audit_event_types: Record<string, number>;
  top_reason_codes: { code: string; count: number }[];
  attention: AttentionCase[];
  recent_review_notes: { case_id: string; action: string; rationale: string }[];
};

const inc = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };
const UNAVAILABLE = new Set(["PARTIAL_UNAVAILABLE"]);

export function isUnavailable(e: EvalLite) { return e.execution_kind === "external_model_unavailable" || UNAVAILABLE.has(e.decision); }

export function buildDigest(from: string, to: string, evals: EvalLite[], reviews: ReviewLite[], audit: AuditLite[]): Digest {
  const byDecision: Record<string, number> = {}, byKind: Record<string, number> = {}, reviewActions: Record<string, number> = {}, auditTypes: Record<string, number> = {}, reasons: Record<string, number> = {};
  const days = new Map<string, { runs: number; mismatches: number }>();
  const attention = new Map<string, Set<string>>();
  const flag = (c: string | null, r: string) => { if (!c) return; if (!attention.has(c)) attention.set(c, new Set()); attention.get(c)!.add(r); };
  let assessable = 0, matches = 0, mismatches = 0, unavailable = 0;
  const caseOf = new Map(evals.map((e) => [e.id, e.test_case_id ?? "unknown"]));
  for (const e of evals) {
    inc(byDecision, e.decision); inc(byKind, e.execution_kind);
    e.reason_codes.forEach((r) => inc(reasons, r));
    const d = days.get(e.created_at.slice(0, 10)) ?? { runs: 0, mismatches: 0 };
    d.runs++;
    if (isUnavailable(e)) { unavailable++; flag(e.test_case_id, "External model unavailable; not assessable"); }
    else if (e.expected_decision_snapshot) {
      assessable++;
      if (e.decision === e.expected_decision_snapshot) matches++;
      else { mismatches++; d.mismatches++; flag(e.test_case_id, `Actual ${e.decision} differs from provisional expected ${e.expected_decision_snapshot}`); }
    }
    if (e.decision === "REVIEW_REQUIRED" || e.decision === "ABSTAIN") flag(e.test_case_id, `Decision ${e.decision} needs reviewer attention`);
    days.set(e.created_at.slice(0, 10), d);
  }
  for (const r of reviews) { inc(reviewActions, r.action); if (r.action === "escalate") flag(caseOf.get(r.evaluation_id) ?? null, "Escalated by reviewer"); }
  for (const a of audit) inc(auditTypes, a.event_type);
  return {
    window: { from, to },
    totals: { evaluations: evals.length, reviews: reviews.length, audit_events: audit.length, assessable, expected_matches: matches, expected_mismatches: mismatches, unavailable },
    by_day: [...days.entries()].sort().map(([day, v]) => ({ day, ...v })),
    by_decision: byDecision, by_execution_kind: byKind, review_actions: reviewActions, audit_event_types: auditTypes,
    top_reason_codes: Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([code, count]) => ({ code, count })),
    attention: [...attention.entries()].map(([case_id, s]) => ({ case_id, reasons: [...s] })).sort((a, b) => b.reasons.length - a.reasons.length).slice(0, 40),
    recent_review_notes: reviews.slice(0, 25).map((r) => ({ case_id: caseOf.get(r.evaluation_id) ?? "unknown", action: r.action, rationale: r.rationale.slice(0, 240) })),
  };
}
