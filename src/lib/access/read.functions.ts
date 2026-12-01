import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireActor } from "./actor-middleware";

// Read-only allowlist: only synthetic prototype tables; user_roles and auth data are never exposed here.
const TABLES = {
  test_cases: "case_id", evaluations: "created_at", rules: "rule_id", sources: "source_id", notes: "note_id",
  note_versions: "version", review_actions: "created_at", audit_events: "timestamp", app_settings: "id",
  group2_rule_map: "rule_id", group2_interface_fields: "position", group2_decision_map: "decision", group2_acceptance_tests: "test_id",
} as const;
export type ReadableTable = keyof typeof TABLES;

export const readRows = createServerFn({ method: "POST" })
  .middleware([requireActor])
  .inputValidator((d: unknown) => z.object({
    table: z.enum(Object.keys(TABLES) as [ReadableTable, ...ReadableTable[]]),
    ascending: z.boolean().default(true), start: z.number().int().min(0), end: z.number().int().min(0),
  }).refine((v) => v.end - v.start < 1000).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from(data.table).select("*")
      .order(TABLES[data.table], { ascending: data.ascending }).range(data.start, data.end);
    if (error) throw new Error(`Could not read ${data.table}.`);
    return JSON.stringify(rows ?? []);
  });
