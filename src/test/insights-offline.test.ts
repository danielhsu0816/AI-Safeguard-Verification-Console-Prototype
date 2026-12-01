import { describe, expect, it, vi } from "vitest";
import { buildDigest } from "@/lib/insights/aggregate";
import { summarizeDigest } from "@/lib/insights/insights.server";

vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse: vi.fn(), GatewayError: class extends Error {} }));

describe("credential-free Run Insights", () => {
  it("retains exact synthetic counts and attention without invoking a model", async () => {
    const { streamResponse } = await import("@lovable.dev/ai-gateway");
    const digest = buildDigest("2026-12-01", "2026-12-02", [{ id: "offline-run", test_case_id: "G2-019", decision: "PARTIAL_UNAVAILABLE", expected_decision_snapshot: "REVIEW_REQUIRED", execution_kind: "external_model_unavailable", reason_codes: [], created_at: "2026-12-01T12:00:00Z" }], [], []);
    const result = await summarizeDigest("Which cases need attention?", digest, true);
    expect(result.insight).toBeNull();
    expect(streamResponse).not.toHaveBeenCalled();
    expect(digest.totals).toMatchObject({ evaluations: 1, unavailable: 1, expected_matches: 0, expected_mismatches: 0 });
    expect(digest.attention.map((c) => c.case_id)).toEqual(["G2-019"]);
  });
});