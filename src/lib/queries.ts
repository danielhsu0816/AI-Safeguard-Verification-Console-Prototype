import { queryOptions } from "@tanstack/react-query";
import { readRows, type ReadableTable } from "@/lib/access/read.functions";
import type { Tables } from "@/integrations/supabase/types";

async function q<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

function wrap<T>(p: Promise<unknown>): PromiseLike<{ data: T[] | null; error: { message: string } | null }> {
  return p.then((data) => ({ data: JSON.parse(data as string) as T[], error: null }), (e: Error) => ({ data: null, error: { message: e.message } }));
}

async function readAll<T>(fetchPage: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; ; start += 500) {
    const page = await q(fetchPage(start, start + 499));
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

export const casesQuery = queryOptions({ queryKey: ["test_cases"], queryFn: () => readAll<Tables<"test_cases">>((start, end) => wrap(readRows({ data: { table: "test_cases", ascending: true, start, end } }))) });
export const evaluationsQuery = queryOptions({ queryKey: ["evaluations"], queryFn: () => readAll<Tables<"evaluations">>((start, end) => wrap(readRows({ data: { table: "evaluations", ascending: false, start, end } }))) });
export const rulesQuery = queryOptions({ queryKey: ["rules"], queryFn: () => readAll<Tables<"rules">>((start, end) => wrap(readRows({ data: { table: "rules", ascending: true, start, end } }))) });
export const sourcesQuery = queryOptions({ queryKey: ["sources"], queryFn: () => readAll<Tables<"sources">>((start, end) => wrap(readRows({ data: { table: "sources", ascending: true, start, end } }))) });
export const notesQuery = queryOptions({ queryKey: ["notes"], queryFn: () => readAll<Tables<"notes">>((start, end) => wrap(readRows({ data: { table: "notes", ascending: true, start, end } }))) });
export const noteVersionsQuery = queryOptions({ queryKey: ["note_versions"], queryFn: () => readAll<Tables<"note_versions">>((start, end) => wrap(readRows({ data: { table: "note_versions", ascending: true, start, end } }))) });
export const reviewsQuery = queryOptions({ queryKey: ["review_actions"], queryFn: () => readAll<Tables<"review_actions">>((start, end) => wrap(readRows({ data: { table: "review_actions", ascending: false, start, end } }))) });
export const auditQuery = queryOptions({ queryKey: ["audit_events"], queryFn: () => readAll<Tables<"audit_events">>((start, end) => wrap(readRows({ data: { table: "audit_events", ascending: false, start, end } }))) });
export const settingsQuery = queryOptions({ queryKey: ["app_settings"], queryFn: () => (async () => { const rows = await readAll<Tables<"app_settings">>((start, end) => wrap(readRows({ data: { table: "app_settings", ascending: true, start, end } }))); const row = rows.find((r) => r.id === 1); if (!row) throw new Error("Settings not found."); return row; })() });
export const group2RulesQuery = queryOptions({ queryKey: ["group2_rule_map"], queryFn: () => readAll<Tables<"group2_rule_map">>((start, end) => wrap(readRows({ data: { table: "group2_rule_map", ascending: true, start, end } }))) });
export const group2InterfaceQuery = queryOptions({ queryKey: ["group2_interface_fields"], queryFn: () => readAll<Tables<"group2_interface_fields">>((start, end) => wrap(readRows({ data: { table: "group2_interface_fields", ascending: true, start, end } }))) });
export const group2DecisionsQuery = queryOptions({ queryKey: ["group2_decision_map"], queryFn: () => readAll<Tables<"group2_decision_map">>((start, end) => wrap(readRows({ data: { table: "group2_decision_map", ascending: true, start, end } }))) });
export const group2AcceptanceQuery = queryOptions({ queryKey: ["group2_acceptance_tests"], queryFn: () => readAll<Tables<"group2_acceptance_tests">>((start, end) => wrap(readRows({ data: { table: "group2_acceptance_tests", ascending: true, start, end } }))) });

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const first = rows[0];
  if (!first) return;
  const headers = Object.keys(first);
  const esc = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    const safe = /^[=+@\-]/.test(s) ? "'" + s : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
