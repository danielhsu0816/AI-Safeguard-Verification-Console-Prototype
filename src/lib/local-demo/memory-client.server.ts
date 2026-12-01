// Local Synthetic Demo data provider: an isolated in-memory stand-in for the subset of the
// Supabase query builder used by server functions. It never contacts Lovable Cloud; every change
// is saved to a local synthetic-only JSON file so runs, reviews and audit records survive restarts.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import seed from "./seed.json";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string } | null; count?: number | null };

const KEYS: Record<string, string> = {
  test_cases: "case_id", rules: "rule_id", sources: "source_id", notes: "note_id", app_settings: "id",
  group2_rule_map: "rule_id", group2_interface_fields: "field_key", group2_decision_map: "decision", group2_acceptance_tests: "test_id",
  evaluations: "id", review_actions: "id", audit_events: "event_id", note_versions: "id",
};
const DEFAULTS: Record<string, () => Row> = {
  evaluations: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), checks: [], reason_codes: [], registry_snapshot: {}, execution_kind: "simulated_candidate", execution_trace: {} }),
  review_actions: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
  audit_events: () => ({ event_id: crypto.randomUUID(), timestamp: new Date().toISOString() }),
  note_versions: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
  test_cases: () => ({ target_rule_ids: [], candidate_finding: {}, proposed_priority: "medium", execution_status: "not_executed", review_status: "unreviewed", created_at: new Date().toISOString() }),
};
// Append-only history, mirroring the database immutability triggers.
const APPEND_ONLY = new Set(["evaluations", "review_actions", "audit_events", "note_versions"]);

const clone = <T,>(v: T): T => structuredClone(v);
function freshStore(): Record<string, Row[]> {
  const s: Record<string, Row[]> = { evaluations: [], review_actions: [], audit_events: [], user_roles: [] };
  for (const [k, v] of Object.entries(seed)) if (Array.isArray(v)) s[k] = clone(v as Row[]);
  return s;
}
const FILE_VERSION = 1;
/** Local file holding the synthetic demo store; override with ABA_LOCAL_DEMO_STORE (set to "off" to disable saving). */
export function localStorePath(): string | null {
  const v = process.env["ABA_LOCAL_DEMO_STORE"];
  if (v === "off") return null;
  return resolve(process.cwd(), v || ".local-demo/store.json");
}
function loadStore(): Record<string, Row[]> {
  const path = localStorePath();
  if (path && existsSync(path)) {
    try {
      const parsed = JSON.parse(readFileSync(path, "utf8")) as { version?: number; synthetic?: boolean; tables?: Record<string, Row[]> };
      if (parsed.version === FILE_VERSION && parsed.synthetic === true && parsed.tables) return { ...freshStore(), ...parsed.tables };
      console.warn("[Local demo] Saved store has an unknown format; starting from the synthetic seed.");
    } catch { console.warn("[Local demo] Saved store could not be read; starting from the synthetic seed."); }
  }
  return freshStore();
}
function saveStore() {
  const path = localStorePath();
  if (!path || !g.__abaLocalDemoStore) return;
  try {
    mkdirSync(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify({ version: FILE_VERSION, synthetic: true, note: "Local Synthetic Demo only. No real patient data.", tables: g.__abaLocalDemoStore }));
    renameSync(tmp, path);
  } catch (e) { console.warn("[Local demo] Could not save local demo data:", (e as Error).message); }
}
const g = globalThis as unknown as { __abaLocalDemoStore?: Record<string, Row[]> };
export function localStore() { return (g.__abaLocalDemoStore ??= loadStore()); }
/** Discards saved local demo data and restarts from the synthetic seed. */
export function resetLocalStore() {
  const path = localStorePath();
  if (path) rmSync(path, { force: true });
  g.__abaLocalDemoStore = freshStore();
}
/** Test helper: forget the in-process copy so the next access reloads from disk (simulates a restart). */
export function dropInProcessStore() { delete g.__abaLocalDemoStore; }

function auditTrigger(table: string, row: Row) {
  const store = localStore();
  if (table === "evaluations") store["audit_events"]!.push({ ...DEFAULTS["audit_events"]!(), actor_id: row["evaluated_by"], event_type: "evaluation_recorded", test_case_id: row["test_case_id"] ?? null, evaluation_id: row["id"], rule_id: row["rule_id"] ?? null, guardrail_decision: row["decision"], note_version: row["note_version"] ?? null, model_version: row["model_version"] ?? null, source_bundle_version: row["source_bundle_version"] ?? null });
  if (table === "review_actions") store["audit_events"]!.push({ ...DEFAULTS["audit_events"]!(), actor_id: row["reviewer_id"], event_type: "review_recorded", evaluation_id: row["evaluation_id"], reviewer_action: row["action"] });
}

class Query implements PromiseLike<Result> {
  private filters: ((r: Row) => boolean)[] = [];
  private sorts: { col: string; asc: boolean }[] = [];
  private from_ = 0; private to_: number | null = null;
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private payload: Row[] = []; private patch: Row = {};
  private returning = false; private one: "single" | "maybe" | null = null;
  private upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  constructor(private table: string) {}
  select(_cols?: string) { if (this.op !== "select") this.returning = true; return this; }
  insert(v: Row | Row[]) { this.op = "insert"; this.payload = Array.isArray(v) ? v : [v]; return this; }
  upsert(v: Row | Row[], o: { onConflict?: string; ignoreDuplicates?: boolean } = {}) { this.op = "upsert"; this.payload = Array.isArray(v) ? v : [v]; this.upsertOpts = o; return this; }
  update(v: Row) { this.op = "update"; this.patch = v; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push((r) => r[c] === v); return this; }
  neq(c: string, v: unknown) { this.filters.push((r) => r[c] !== v); return this; }
  gte(c: string, v: unknown) { this.filters.push((r) => (r[c] as never) >= (v as never)); return this; }
  lte(c: string, v: unknown) { this.filters.push((r) => (r[c] as never) <= (v as never)); return this; }
  in(c: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
  is(c: string, v: unknown) { this.filters.push((r) => (r[c] ?? null) === v); return this; }
  filter(c: string, op: string, v: unknown) {
    if (op === "eq") return this.eq(c, v);
    if (op === "neq") return this.neq(c, v);
    if (op === "not.is" || (op === "not" && v === "is.null")) { this.filters.push((r) => r[c] != null); return this; }
    if (op === "is") return this.is(c, v === "null" ? null : v);
    throw new Error(`Local demo: unsupported filter ${op}`);
  }
  not(c: string, op: string, v: unknown) { if (op === "is" && v === null) this.filters.push((r) => r[c] != null); else this.filters.push((r) => r[c] !== v); return this; }
  order(col: string, o: { ascending?: boolean } = {}) { this.sorts.push({ col, asc: o.ascending ?? true }); return this; }
  range(a: number, b: number) { this.from_ = a; this.to_ = b; return this; }
  limit(n: number) { this.to_ = this.from_ + n - 1; return this; }
  single() { this.one = "single"; return this; }
  maybeSingle() { this.one = "maybe"; return this; }
  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run()).then(ok, bad);
  }
  private matches(rows: Row[]) { return rows.filter((r) => this.filters.every((f) => f(r))); }
  private run(): Result {
    const store = localStore();
    const rows = (store[this.table] ??= []);
    const key = KEYS[this.table];
    let out: Row[] = [];
    if (this.op === "select") {
      out = this.matches(rows);
      for (const s of [...this.sorts].reverse()) out = [...out].sort((x, y) => { const a = x[s.col] as never, b = y[s.col] as never; return (a < b ? -1 : a > b ? 1 : 0) * (s.asc ? 1 : -1); });
      out = out.slice(this.from_, this.to_ === null ? undefined : this.to_ + 1);
    } else if (this.op === "insert" || this.op === "upsert") {
      const conflict = this.upsertOpts.onConflict ?? key;
      for (const p of this.payload) {
        const row = { ...(DEFAULTS[this.table]?.() ?? {}), ...clone(p) };
        const existing = this.op === "upsert" && conflict ? rows.find((r) => r[conflict] === row[conflict]) : undefined;
        if (this.op === "insert" && key && !APPEND_ONLY.has(this.table) && rows.some((r) => r[key] === row[key])) return { data: null, error: { message: `duplicate key value violates unique constraint (${this.table}.${key})` } };
        if (existing) { if (!this.upsertOpts.ignoreDuplicates) Object.assign(existing, row); continue; }
        rows.push(row); out.push(row); auditTrigger(this.table, row);
      }
    } else {
      if (APPEND_ONLY.has(this.table)) return { data: null, error: { message: `${this.table} is append-only` } };
      out = this.matches(rows);
      if (this.op === "update") out.forEach((r) => Object.assign(r, clone(this.patch)));
      else store[this.table] = rows.filter((r) => !out.includes(r));
    }
    if (this.op !== "select") saveStore();
    if (this.op !== "select" && !this.returning) return { data: null, error: null };
    const data = clone(out);
    if (this.one) {
      if (data.length > 1 || (this.one === "single" && data.length === 0)) return { data: null, error: { message: "Expected a single row" } };
      return { data: data[0] ?? null, error: null };
    }
    return { data, error: null };
  }
}

export function createLocalDemoClient() {
  return {
    from: (table: string) => new Query(table),
    rpc: async () => ({ data: null, error: { message: "Database functions are unavailable in Local Synthetic Demo mode." } }),
  };
}
