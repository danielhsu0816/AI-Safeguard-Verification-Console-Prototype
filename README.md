# ABA Guardrail Studio — AI Safeguard Verification Console (Prototype)

A research prototype for testing whether candidate findings about **synthetic** ABA session notes are safe to release. It checks each finding against registered rules, approved sources and the note text, and either releases it, suppresses it, or sends it to human review.

> **Research Prototype — Synthetic Data Only — Not Clinically Validated.** Never enter real patient records or PHI. The safeguard runner has no live clinical evaluator: external-model tests report *unavailable*. Hosted Run Insights has a separate, optional AI Gateway summary service; the local demo uses exact counts and deterministic attention lists without calling a model.

## Objectives

- Show a verification layer that fails closed when evidence, sources or rules are missing.
- Keep every evaluation, review and note version append-only and audited.
- Measure results only from runs that actually executed, never from imported expectations.

## Group 2 responsibilities and modules

Group 2 owns the 32 original synthetic fixtures, preserved case/rule IDs and test text, target-rule mapping, evidence checks, expected safe feedback and forbidden-output checks. Expectations are provisional inputs, never execution results. The Rule_Map, Group1_Interface, Decision_Map and Acceptance_Tests workbook sheets remain four separate models.

- **Dashboard:** filters and statistics calculated from saved executions; fresh installs show unmeasured results rather than invented passes.
- **Test Case Laboratory:** all 32 Group 2 fixtures plus 16 preserved legacy cases; individual/batch runs, search, failure filter, conflict-rejecting idempotent CSV import and CSV results export.
- **Evidence Verification:** original scenario, immutable note version, captured source/rule registry, detected issues, checks and decisions.
- **Rule & Source Registry / Group 2 Reference Models:** registered criteria, source passages and original workbook mappings; mappings are not approved payer sources.
- **Human Review Queue:** simulated reviewer actions with required rationales, separate from machine decisions, recorded in append-only history.
- **Revision Comparison:** immutable synthetic note versions and before/after finding comparisons. Run the existing version-specific fixtures to re-evaluate v1/v2; saving a new note version does not automatically execute tests or retarget a fixture.
- **Audit Trail:** execution, review, version and settings events; CSV export.
- **Run Insights:** date-range counts and rule-identified attention cases offline; optional model summaries only in connected mode.
- **Settings and page guides:** reversible availability controls and page-specific guidance.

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
4. Decision: `RELEASE_FLAG`, `NO_FLAG`, `SUPPRESS`, `ABSTAIN`, `REVIEW_REQUIRED` or `PARTIAL_UNAVAILABLE`. A case passes only when its independently calculated result matches the provisional expectation. Unavailable runs are excluded from pass/fail comparisons.
5. Reviewers record actions; everything is logged in the Audit Trail.

## Folder structure

```
src/
  components/app/    app shell, page guides, verification views
  hooks/             auth/demo identity hook
  lib/guardrail/     engine
  lib/group2/        32 Group 2 cases + workbook models (source.json), import, runner
  lib/access/        demo mode and access control
  lib/local-demo/    synthetic seed and persistent local store
  lib/insights/      exact-count digest and optional hosted summary
  routes/            pages (dashboard, tests, verify, registry, review, revisions, audit, group2, insights, settings)
  test/              Vitest tests
drizzle/migrations/  database schema, policies, triggers, seed data
supabase/            backend config
```

## Local setup — Local Synthetic Demo (no backend needed)

Requires Node.js **22.12+** or Node.js **24** and Bun. The GitHub import was checked on Windows with Node.js 24.19.0 and Bun 1.4.5. Dependency installation requires internet access; after installation, core local demo workflows require no external services.

### Clone and run

Open PowerShell and run:

```powershell
git clone https://github.com/danielhsu0816/AI-Safeguard-Verification-Console-Prototype.git
cd AI-Safeguard-Verification-Console-Prototype
bun install --frozen-lockfile
bun run test
bun run build
bun run dev
```

Run these commands from the **repository root**, where `package.json` is located. Older nested `ABA-Guardrail-Studio` copies are preserved for history; the root application contains this update.

If you downloaded the source ZIP instead, extract it and open PowerShell in the application folder containing `package.json`.

Open the local URL printed by Vite. Stop the development server with **Ctrl+C**. The build command compiles the hosted deployment target; use `bun run dev` for the local demo.

Do not create an `.env` file for the local demo. Also ensure your shell has no backend environment variables configured.

With no `.env` file (no `VITE_SUPABASE_URL` / `SUPABASE_URL`), the app starts in **Local Synthetic Demo** mode:
- Opens straight to the Dashboard as the synthetic "Demo Researcher"; no login, cloud credentials, database or LLM key.
- Data comes from `src/lib/local-demo/seed.json`: the 32 Group 2 cases (Not Run, Provisional — Clinical Review Required), 16 legacy fixtures, the four workbook models, and the synthetic rules, sources and notes. Evaluation/review/audit history starts empty.
- Test runs, review decisions and audit records are saved to `.local-demo/store.json` (gitignored, synthetic only) and survive restarts. Delete that file to start again from the seed. A banner reads "Local Synthetic Demo — No Real Patient Data".
- Deterministic checks, simulated candidates and the always-unavailable external model are labeled exactly as in the hosted app.
- It never connects to any hosted database, so it cannot read or bypass production data or security.
- `ABA_LOCAL_DEMO_STORE` optionally selects another synthetic store path. Set it to `off` to disable saving. No local run data or stored review rationale is included in this export.
- Run Insights never calls AI Gateway locally. It preserves exact counts and deterministic attention reasons, clearly marked as not model-generated.

### Try the end-to-end demo

1. Open **Test Case Laboratory**, search `G2-`, and confirm 32 original cases.
2. Run G2-001 (deterministic time-field check), G2-021 (simulated candidate safeguard), and G2-019 (external-model execution unavailable). These outcomes are tests, not clinical facts.
3. Use **Verify evidence** to inspect execution provenance and source checks.
4. Run all tests to populate the **Human Review Queue**. Enter a synthetic rationale and escalate a case; inspect the saved action in **Audit Trail**.
5. In **Revision Comparison**, compare N-001 v1/v2. The TC-001/TC-002 fixtures exercise the missing/resolved signature; **Start from latest → Save version** records another immutable synthetic version.
6. Use **Export results** in the laboratory or **Export CSV** in Audit Trail. Results reflect stored runs, including mismatches/unavailable outcomes.
7. Restart `bun run dev`: saved runs, rationales and events persist. To reset, stop the server and delete `.local-demo/store.json`.

## Connecting your own backend (optional)

```powershell
Copy-Item .env.example .env     # PowerShell: fill in your own backend values
```
Cloud Mode is optional and not required to build or run this package. A separately provisioned compatible backend requires paired browser/server URL and publishable-key values, a private server-only writer credential, schema migrations and configured access roles/providers. Never put a private key in a `VITE_*` variable. Lovable Cloud manages its private credentials; those credentials cannot be downloaded with this package.

Apply the SQL files in `drizzle/migrations/` in order in your own compatible database, and configure authentication and protected admin/reviewer roles before restoring access controls. Then use **Load Group 2 package** for an idempotent import. Hosted Cloud data, policies and private credentials have not been exported. Do not turn on Cloud Mode with incomplete credentials or use this prototype with real patient data.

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

### GitHub collaboration

Repository: [AI Safeguard Verification Console Prototype](https://github.com/danielhsu0816/AI-Safeguard-Verification-Console-Prototype)

The final source package was published on `codex/latest-aba-local-demo` through [pull request #2](https://github.com/danielhsu0816/AI-Safeguard-Verification-Console-Prototype/pull/2). Existing history, repository metadata and older nested application copies were preserved.

For future changes, start from the latest `main`, create a feature branch, review the changes, run the relevant checks and open a pull request. Never replace the checkout's `.git` folder or force-push shared history. After a pull request is merged, its feature branch can be deleted; the merged code and commit history remain in `main`.

### Validation of the GitHub import

The following checks were independently completed on Windows with Node.js 24.19.0 and Bun 1.4.5:

| Check | Result |
| --- | --- |
| Frozen dependency installation | Passed |
| Automated tests | 57 passed across 10 test files |
| Production build | Passed with nonfatal warnings |
| Diff whitespace check | Passed |
| Credential scans and synthetic fixture review | No secrets or apparent real PHI found |

The user also confirmed that the local app works. No actual environment files, saved demo history, dependencies or build artifacts were committed. No database migration was executed during publication.

`QA-REPORT.md` documents the earlier Linux and browser acceptance checks supplied with the archive. Those checks are distinct from the Windows checks above; this import did not repeat the full browser acceptance suite or recertify hosted Cloud behavior.

## Current limitations

- No live clinical evaluator; external-model test runs are always unavailable. Hosted Run Insights model summaries are optional, not verification decisions. Offline questions are not answered by a simulated LLM.
- Expected decisions are provisional and need clinical review.
- Demo mode lets anyone with the URL read and change synthetic data.
- Rule sources are synthetic, not approved payer documents.
- A new saved note version is not automatically evaluated; fixtures remain bound to their original inputs. The preserved dry-run adapter supports explicitly supplied version-bound candidate findings, not a real evaluator.
- `bun run build` targets the existing hosted Worker deployment. The verified standalone local entry is `bun run dev`; a Windows desktop installer or offline production server is not included.
- Windows dependency installation, automated tests and production build were verified during the GitHub import. Earlier Linux/browser acceptance results are documented in `QA-REPORT.md`. Hosted Cloud behavior and clinical validity were not recertified.
