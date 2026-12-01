import { describe, expect, it } from "vitest";
import { buildDigest, type EvalLite } from "@/lib/insights/aggregate";

const ev = (id: string, c: string, decision: string, expected: string | null, kind = "deterministic_rule_check"): EvalLite => ({ id, test_case_id: c, decision, expected_decision_snapshot: expected, execution_kind: kind, reason_codes: [], created_at: "2026-11-20T10:00:00Z" });

describe("Run Insights digest", () => {
  const d = buildDigest("a", "b", [ev("1", "G2-001", "RELEASE_FLAG", "RELEASE_FLAG"), ev("2", "G2-002", "SUPPRESS", "RELEASE_FLAG"), ev("3", "G2-003", "PARTIAL_UNAVAILABLE", "SUPPRESS", "external_model_unavailable")], [{ evaluation_id: "1", action: "escalate", rationale: "x", created_at: "2026-11-21T00:00:00Z" }], []);
  it("counts unavailable runs separately, never as matches or mismatches", () => {
    expect(d.totals).toMatchObject({ assessable: 2, expected_matches: 1, expected_mismatches: 1, unavailable: 1 });
  });
  it("flags mismatched, unavailable and escalated cases for attention, not clean matches without escalation", () => {
    expect(d.attention.map((a) => a.case_id).sort()).toEqual(["G2-001", "G2-002", "G2-003"]);
    expect(buildDigest("a", "b", [ev("1", "G2-001", "RELEASE_FLAG", "RELEASE_FLAG")], [], []).attention).toEqual([]);
  });
});
