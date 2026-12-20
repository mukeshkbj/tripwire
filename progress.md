# Tripwire — progress

Plan of record: `C:\Users\mukes\.devin\plans\plan-5f537ae6529b7b9a.md`

## Done (Phase 1 scaffold, Oct 29)

- Repo scaffold in `D:\Codeliegst\tripwire`: manifest.yml, package.json,
  tsconfig, .gitignore.
- Engine core (pure TS, no Forge imports): `model`, `parser` (macro fields →
  Decision), `scopeIndex` (per-key index + glob→regex + global fallthrough),
  `pipeline` (scope match → LLM verdict → evidence gate), `evidenceGate`,
  `supersession`. Fixed a bug where the global-decision check read
  index-wide state.
- Forge layer: `store` (KVS + cursor pagination), `jiraApi` fetchers,
  `checkAndRecord` (dedupe + persist + TWG write gate), `actions` (8 action
  functions incl. approve-exception), `triggers` (issue/page/PR events +
  daily rescan), `panels` (3 resolvers), `graph` (setEntities write-back,
  document-type fallback), `forgeLlm` (stub → `unclear`), `prompt.ts`
  (injection-guarded judge prompt).
- UI placeholders (plain HTML + @forge/bridge CDN): issue panel, register,
  decision macro — real Custom UI React builds come in the UI phase.
- `SKILL.md` for IDE agents; `docs/judges-setup.md`; `docs/architecture.md`;
  `scripts/seed-demo.ts` (10 decisions incl. DEC-9, 3 seeded stories);
  README, MIT LICENSE.
- Verified: `tsc --noEmit` clean; `vitest run` 19/19 green incl. the DEC-9
  Redis demo scenario and hallucination-drop through the evidence gate.

## Done (deploy + live verification, Oct 30)

- Dev site provisioned: `one-atlas-bjfw.atlassian.net` (demo content, expires
  ~Jan 28). App id: `ari:cloud:ecosystem::app/cd624c65-7f9e-4d39-9325-457be1b51633`
  in Developer Space "Tripwire".
- `forge lint` clean. Deployed to `development`, currently **v5.6.0**,
  installed + upgraded in Jira AND Confluence. **Runs on Atlassian eligible.**
- `@forge/llm` wired (`chat`, claude-sonnet-4-5, temp 0, JSON parse, `unclear`
  fallback) — real hosted LLM, no egress, RoA preserved. Requires `llm`
  module + `read:page:confluence`/`read:space:confluence` granular scopes.
- Demo data: `PAY` project; `TW` Confluence space; decision-register page
  **3670017** with 10 explicit-id decision macros (DEC-9 = no new
  datastores); bootstrap issue **PAY-16** (label `tripwire-decision-source`,
  carries page id in summary/description — drives ingest from Jira context).
- **Live pipeline verified end-to-end**: create PAY-21 ("Cache payment
  lookups in Redis") → issue trigger → `fetchIssue` → scope index →
  LLM verdict → logs show `10 decisions [all correct], DEC-2:unclear
  DEC-9:conflicts` → 2 conflict records written (DEC-9 conflicts + DEC-2
  unclear note).

## Hard-won platform facts (do not relearn)

- **Forge KVS is per-product installation.** Page-trigger ingests write to
  the Confluence install's store; Jira checks read the Jira install's store.
  Decisions must be ingested from a Jira-context path (bootstrap issue) or
  the check reads an empty store. (Long-term fix: cross-context sync or a
  single ingestion surface per context.)
- **Confluence trigger payload uses `content.id`, not `page.id`** — the
  `event.page?.id` guard silently returned; fixed to accept both.
- `avi:confluence:*:page` events DO fire for REST v2 page writes (verified).
- Confluence v1 CQL (`/wiki/rest/api/content/search`) and v2 `?title=` /
  `?label=` list params are effectively dead ends from `asApp` — CQL is
  ignored/empty, title filter returns nothing. v2 `GET /pages/{id}` works
  once granular scopes (`read:page:confluence`) are declared — classic
  `read:confluence-content.*` scopes alone get 401.
- Space permission matters: the app user cannot read pages in some demo
  spaces (ENGS page fetch returned empty); dedicated `TW` space works.
- `forge deploy` major-version bumps (llm module, scope changes, webtrigger)
  need `--approve MAJOR_VERSION_RULE` + `forge install --upgrade`; minor
  deploys auto-track the installed version.
- `webtrigger` makes the app Runs-on-Atlassian **ineligible** — removed;
  ingestion went to macro-resolver ("sync on view") + bootstrap instead.
- `forge login -u <email> -t <api-token> --non-interactive` works headless.
- Function keys ≤23 chars; module keys share one namespace (action key and
  function key can't both be `check-against-decisions` → `-fn` suffix).
- `jira:issuePanel` requires `icon: resource:<key>;<file>`.
- Auto DEC-N id generation by document index collides with explicit ids —
  all seeded macros must carry explicit `id` params (done: DEC-1..DEC-10).

## Week-0/1 spike checklist — updated

- [x] `forge register` → real app.id in manifest.
- [x] `forge lint` clean (fixed macro module name, action schema, icon,
  styles, key collisions, scopes).
- [ ] `rovo:mcp` Preview enabled on the tenant? (blocks Bonus 2 + demo beat)
- [ ] TWG `setEntities` — needs a connection id source (`config:connection-id`
  currently unset → graph writes skipped). Find where the id comes from.
- [ ] Bitbucket PR surface: Code Insights report vs PR comment — `onPrEvent`
  exists but no Bitbucket trigger/module wired yet.
- [x] Forge-hosted LLM — `@forge/llm` works on the tenant (DEC-9 verdict
  produced by claude-sonnet-4-5 with correct verdict).
- [ ] Confirm Devpost form allows opting into all four bonus prizes.

## Known gaps / next work

- Issue panel / register / macro UI are placeholder HTML; verify panel shows
  the PAY-21 conflict in the UI (needs a browser session on the site).
- Rovo agent actions and `rovo:mcp` tools are deployed but untested —
  needs Rovo chat on the tenant.
- Verify evidence quote stored on the DEC-9 conflict (evidence gate path).
- TWG write-back: `connection-id` config unset; resolve connection flow.
- Custom UI: replace HTML stubs with Vite React apps (Atlaskit components).
- Exception flow is draft-only (request → approve); add expiry enforcement
  in the rescan.
- `rescan` only rechecks issues; extend to PR/page targets.
- `npm audit`: 6 vulnerabilities in transitive deps — review before
  Marketplace listing.
- esbuild postinstall was blocked by npm allowScripts; vitest passed anyway —
  approve it if a build later needs it.

## Verification commands

- `npx tsc --noEmit` — clean
- `npx vitest run` — 19/19
