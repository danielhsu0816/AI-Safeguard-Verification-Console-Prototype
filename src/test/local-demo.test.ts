process.env["ABA_LOCAL_DEMO_STORE"] = "off";
import { beforeEach, describe, expect, it } from "vitest";
import { createLocalDemoClient, localStore, resetLocalStore } from "@/lib/local-demo/memory-client.server";

describe("Local Synthetic Demo store", () => {
  beforeEach(() => resetLocalStore());
  it("seeds all 32 Group 2 cases as Not Run and provisional", async () => {
    const { data } = await createLocalDemoClient().from("test_cases").select("*").filter("import_bundle", "not.is", null);
    const rows = data as { execution_status: string; actual_decision: unknown; review_status: string }[];
    expect(rows).toHaveLength(32);
    expect(rows.every((r) => r.execution_status === "not_executed" && r.actual_decision === null && r.review_status === "Provisional — Clinical Review Required")).toBe(true);
  });
  it("keeps evaluation history append-only and audits inserts", async () => {
    const db = createLocalDemoClient();
    const { data } = await db.from("evaluations").insert({ test_case_id: "G2-001", decision: "RELEASE_FLAG" }).select("id").single();
    expect((data as { id: string }).id).toBeTruthy();
    expect((await db.from("evaluations").update({ decision: "SUPPRESS" }).eq("test_case_id", "G2-001")).error).not.toBeNull();
    expect(localStore()["audit_events"]!.some((e) => e["event_type"] === "evaluation_recorded")).toBe(true);
  });
  it("never overwrites existing rows on an ignore-duplicates upsert", async () => {
    const db = createLocalDemoClient();
    await db.from("test_cases").upsert([{ case_id: "G2-001", title: "changed" }], { onConflict: "case_id", ignoreDuplicates: true });
    const { data } = await db.from("test_cases").select("title").eq("case_id", "G2-001").maybeSingle();
    expect((data as { title: string }).title).not.toBe("changed");
  });
});
