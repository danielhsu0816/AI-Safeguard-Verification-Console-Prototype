<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep content screens in the authenticated TanStack route subtree; public index and auth pages share a sign-in console so the application opens directly.
- Use the pure typed guardrail engine for all verification, invoked only through authenticated server functions; audited predicates release findings, unrestricted prose requires human review.
- Store application roles in protected user_roles rows; browser clients have read-only access to application records and verified server actions own privileged writes to prevent forged safety decisions.
- Append evaluation, review and note-version records; database triggers enforce immutability and atomically audit evaluation/review inserts without note text.
- Snapshot the registry with evaluations and verify SHA-256 passage integrity; historical evidence screens read the captured registry rather than current edits.
- Use a replaceable evaluator contract with no live model implementation; dry-run requests must match a persisted note version and registered profile before verification.
- Derive dashboard measurements from stored evaluations and paginate reads so repeated runs never silently truncate metrics.
- Preserve Group 2 original records in idempotent conflict-rejecting imports and four separate workbook models; mappings and expectations are not executions or approved payer sources.
- Keep Group 2 fixture inputs independent of expected decisions; persist execution provenance and exclude unavailable executions from pass rates to prevent imported expectations becoming results.
- Keep page walkthroughs in the shared PageGuide with route-specific content; links and control highlighting never execute writes so guidance cannot change test or review outcomes.
- Prototype access is controlled by `AUTH_REQUIRED` in src/lib/access/demo-mode.ts; when false, server functions act as a fixed synthetic demo admin via the server-only client and all page reads go through an allowlisted server read function, so flipping one flag restores sign-in and RLS-scoped access.
- Local Synthetic Demo activates only when Cloud env vars are absent (`HAS_CLOUD_ENV` in src/lib/access/cloud-env.ts client-side, `isLocalDemo()` in backend.server.ts server-side) and serves an isolated store seeded from src/lib/local-demo/seed.json and saved to the gitignored .local-demo/store.json (ABA_LOCAL_DEMO_STORE overrides; "off" disables) so local runs survive restarts; privileged writes go through `privilegedClient()` so clones run without credentials while Cloud deployments keep their auth and RLS unchanged.
- Run Insights builds an exact digest server-side (src/lib/insights/aggregate.ts) and sends only that digest, never note text, to the AI Gateway default model; case IDs the model names are filtered to the digest so generated summaries cannot invent cases.
- Local Run Insights skips the model entirely and returns exact counts and deterministic attention reasons; connected model failures retain that digest so service availability cannot hide records.
