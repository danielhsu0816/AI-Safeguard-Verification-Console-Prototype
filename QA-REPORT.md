# ABA Guardrail Studio — Final Package QA

Verified on 2026-12-01 UTC. Research Prototype — Synthetic Data Only — Not Clinically Validated.

## Environment and isolation
- Linux sandbox, Node.js 22.23.5, Bun 1.4.4, Chromium through Playwright.
- A separate source copy was installed under `/tmp`, without `.env`, dependency folders, build output, saved demo data or repository metadata.
- All environment variables whose names contained SUPABASE, LOVABLE, SANDBOX or API_KEY were removed from install/test/build/dev subprocesses.
- Local app: `http://127.0.0.1:8091`, started with `bun run dev --host 127.0.0.1 --port 8091`.
- Browser requests outside the local app were blocked. The final acceptance run attempted **zero external requests**. Dependencies were installed online before this check.
- The connected preview/database was not used for these synthetic workflow writes.

## Commands actually executed
| Command | Result |
| --- | --- |
| `bun install --frozen-lockfile` | PASS — 553 packages installed from the existing lockfile |
| `bun run test --maxWorkers=2` | PASS — final run: 57 tests, 10 test files, 0 failed |
| `bun run build` | PASS — final source compiled successfully with the preserved hosted deployment target |
| `bun run dev --host 127.0.0.1 --port 8091` | PASS — credential-free Dashboard opened without login |
| Playwright offline acceptance script | PASS — final assertions below |

The first baseline test/build run passed 56 tests. One regression test was added for offline Insights, bringing the final total to 57. Tests were rerun after the final mobile adjustment. Worker build warnings about the deprecated `inputValidator` spelling, chunk size, redundant path plugin and ignored `inlineDynamicImports` were nonfatal; no build error remained. The connected preview also reported `build OK` after edits.

## End-to-end checks
- Dashboard opened directly as the synthetic demo researcher, with empty/unmeasured initial execution history.
- Laboratory contained **all 32 original Group 2 cases**, plus 16 preserved legacy fixtures (48 total); originals and provisional expectations were not changed.
- Search `G2-` returned exactly 32 rows. Reimport returned **0 imported / 32 unchanged** and preserved existing runs.
- Batch execution ran all 48 cases. First complete batch: 40 expected matches, 7 mismatches, 1 unavailable; all six guardrail decision types appeared. These are provisional fixture comparisons, not clinical validation.
- Representative individual runs: **G2-001 → RELEASE_FLAG** (deterministic time-field verification); **G2-021 → SUPPRESS** (simulated candidate guardrail); **G2-019 → PARTIAL_UNAVAILABLE** (no external model execution). Actual results were read back through the UI.
- Evidence pages opened for those three cases and displayed scenario/check/decision records without a page-load error.
- Reviewer escalation with a synthetic rationale was recorded for G2-019 and read back after reload. An earlier review action also persisted across actual local server restarts.
- N-001 v1/v2 comparison showed R-SIG-01 resolved after the version-bound TC-001/TC-002 fixtures executed. A new immutable v3 was saved through the UI, and `note_version_saved` appeared in Audit Trail.
- Audit Trail showed execution, review and note-version events after a fresh local process launch.
- Laboratory CSV export downloaded and parsed successfully with **48 case rows**.
- Registry, Group 2 reference models, settings, audit, review, revisions, evidence, insights and Dashboard loaded without uncaught browser errors.
- Offline Run Insights returned exact date-range counts and deterministic case-attention reasons, explicitly stating **no model was called**. G2-019 appeared as unavailable/escalated.
- At 908×842 and 390×844, final Insights controls and result text fit without horizontal page overflow; screenshots were visually inspected.
- Persistence unit tests cover evaluations, reviews, audit history and the synthetic marker after in-process reload, plus reset behavior. Real dev-server restarts also preserved the UI records.

## Failures found and corrected
1. Offline Insights originally attempted a model call and lost the exact-count result when credentials were absent. It now skips the model locally; connected AI failures also retain the digest. The new regression test asserts that no model is invoked.
2. A long suggested question caused 17px of horizontal overflow on a 390px screen. Grid tracks now shrink and suggestion text wraps; final overflow assertions passed.
3. Two early browser checks used an incorrect accessible button selector and queried rows before loading completed. The scripts were corrected to wait for G2-032 and inspect table rows; these were test-script errors, not missing cases.
4. A dev process retained old server-function code during staging/build edits. Fresh isolated launches loaded final code and verified persistence. The final completed browser run had **no uncaught page errors**.

## Package contents and exclusions
The ZIP includes one application root, source, public assets, existing database migrations/configuration, lockfile, tests, README, optional `.env.example`, architecture rules and this report. It excludes `.git`/`.jj`, dependencies, build output, actual environment files, private credentials, local demo runtime history and private project metadata. The seed is exclusively synthetic; evaluation/review/audit histories start empty on extraction.

## Remaining limitations / not claimed
- A physical Windows machine was **not available**. Commands and Windows-friendly path handling were verified on Linux; this is not a claim of Windows OS execution testing.
- Dependency installation requires internet. Core workflows subsequently need no Cloud service or LLM key.
- No live clinical evaluator exists. Unavailable external-model tests are not marked passed. Offline Insights is not a language model and does not fabricate free-form answers.
- Newly saved note versions are not automatically executed or substituted into original fixtures. Re-evaluation of the existing v1/v2 example works through version-specific cases; the preserved dry-run adapter requires explicit version-bound candidate inputs.
- The build retains the hosted Worker target; the local standalone development entry is `bun run dev`. No Windows executable or standalone production-server installer was requested or produced.
- Cloud schema/auth restoration and hosted AI quality were not re-certified. Existing backend integration and migrations were preserved, not exported as live/private database contents.
- No direct push, new branch or pull request was created in the requested GitHub repository. README describes a history-preserving local branch/PR workflow.
- This remains a synthetic research prototype: no HIPAA certification, clinical validation, real patient handling or claim of eliminating hallucinations.