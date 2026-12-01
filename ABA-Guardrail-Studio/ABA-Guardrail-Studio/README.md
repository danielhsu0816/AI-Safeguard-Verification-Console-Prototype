# ABA Guardrail Studio — AI Safeguard Verification Console (Prototype)

A research prototype for testing whether candidate findings about **synthetic** ABA session notes are safe to release. It checks each finding against registered rules, approved sources and the note text, and either releases it, suppresses it, or sends it to human review.

> **Limits:** synthetic data only. Not clinically validated, makes no compliance claims, and must never receive real patient records or PHI. No live language model is connected; "external model" runs always report *unavailable*.

## Objectives
- Show a verification layer that fails closed when evidence, sources or rules are missing.
- Keep every evaluation, review and note version append-only and audited.
- Measure results only from runs that actually executed, never from imported expectations.

## Technology stack
- TanStack Start (React 19, TypeScript, Vite), file-based routing, server functions
- Tailwind CSS v4 with shadcn/ui components
- Postgres backend with row-level security (Supabase-compatible), Drizzle Kit SQL migrations
- Vitest for automated tests

## Architecture
- `src/lib/guardrail/` — pure, typed guardrail engine (checks, metrics, privacy, review policy)
- `src/lib/group2/` — Group 2 fixture import (idempotent, conflict-rejecting) and test runner
- `src/lib/*.functions.ts` — server functions; all privileged writes happen here
- `src/lib/access/` — demo-mode switch (`AUTH_REQUIRED`), actor middleware, allowlisted read function
- Database triggers enforce immutability of history and write audit events

## Guardrail workflow
1. A test case supplies a synthetic note version and a candidate finding.
2. The runner records the execution kind: **deterministic rule check**, **simulated candidate**, or **external model (unavailable)**.
3. The engine checks schema, rule registration, applicability, note version, source approval and passage hash, evidence, numeric and clinical claims, prompt-injection, authority overreach and personal identifiers.
4. Decision: release, suppress, or human review. A case passes only when the calculated decision matches its expected decision.
5. Reviewers record actions; everything is logged in the Audit Trail.

## Folder structure
```
src/
  components/app/    app shell, page guides, verification views
  hooks/             auth/demo identity hook
  lib/guardrail/     engine
  lib/group2/        32 Group 2 cases + workbook models (source.json), import, runner
  lib/access/        demo mode and access control
  routes/            pages (dashboard, tests, verify, registry, review, revisions, audit, group2, settings)
  test/              Vitest tests
drizzle/migrations/  database schema, policies, triggers, seed data
supabase/            backend config
```

## Local setup
Requires Node.js 20+ and [Bun](https://bun.sh) (npm also works).
```sh
bun install
cp .env.example .env     # fill in your own backend values
bun run dev              # http://localhost:8080
```
Create a Postgres/Supabase project and apply the SQL files in `drizzle/migrations/` in order. Then open the Test Case Laboratory and click **Load Group 2 package** to import the 32 cases.

## Testing
```sh
bun run test     # unit tests
bun run build    # production build
```

## Access modes
`src/lib/access/demo-mode.ts` sets `AUTH_REQUIRED = false`, so the app opens directly as a synthetic "Demo Researcher" (admin + reviewer). Set it to `true` to restore sign-in and role-based access before any non-demo use.

## Contributing
- Work on a feature branch and open a pull request; don't force-push `main`.
- Keep data synthetic. Add or update a test for any change to guardrail decisions.
- Add schema changes as new migration files; never edit applied ones.
- Read `AGENTS.md` for the architecture rules.

## Current limitations
- No live LLM integration; external-model runs are always unavailable.
- Expected decisions are provisional and need clinical review.
- Demo mode lets anyone with the URL read and change synthetic data.
- Rule sources are synthetic, not approved payer documents.
