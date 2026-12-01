import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "aba-demo-"));
process.env["ABA_LOCAL_DEMO_STORE"] = join(dir, "store.json");
const mod = await import("@/lib/local-demo/memory-client.server");

describe("Local Synthetic Demo persistence", () => {
  beforeEach(() => mod.resetLocalStore());
  afterAll(() => { delete process.env["ABA_LOCAL_DEMO_STORE"]; rmSync(dir, { recursive: true, force: true }); });
  it("keeps evaluations, reviews and audit records after a restart", async () => {
    const db = mod.createLocalDemoClient();
    const { data } = await db.from("evaluations").insert({ test_case_id: "G2-001", decision: "RELEASE_FLAG" }).select("id").single();
    const id = (data as { id: string }).id;
    await db.from("review_actions").insert({ evaluation_id: id, action: "escalate", reviewer_id: "demo" });
    mod.dropInProcessStore();
    const after = mod.createLocalDemoClient();
    expect(((await after.from("evaluations").select("*").eq("id", id)).data as unknown[])).toHaveLength(1);
    expect(((await after.from("review_actions").select("*").eq("evaluation_id", id)).data as unknown[])).toHaveLength(1);
    const types = mod.localStore()["audit_events"]!.map((e) => e["event_type"]);
    expect(types).toContain("evaluation_recorded");
    expect(types).toContain("review_recorded");
  });
  it("marks the saved file as synthetic", async () => {
    await mod.createLocalDemoClient().from("evaluations").insert({ test_case_id: "G2-002", decision: "SUPPRESS" });
    expect(JSON.parse(readFileSync(process.env["ABA_LOCAL_DEMO_STORE"]!, "utf8")).synthetic).toBe(true);
  });
  it("reset discards saved runs", async () => {
    await mod.createLocalDemoClient().from("evaluations").insert({ test_case_id: "G2-003", decision: "SUPPRESS" });
    mod.resetLocalStore(); mod.dropInProcessStore();
    expect(mod.localStore()["evaluations"]).toHaveLength(0);
  });
});
