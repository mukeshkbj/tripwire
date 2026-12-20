# Tripwire: progress

Deadline: Tue 22 Dec 2026 20:00 UK. Target: app, repo and docs ready Mon 21 Dec
evening; the user records the video and submits Tuesday morning.

## Done (20 Dec)

- Git repo with a baseline commit, then focused commits.
- Dependencies: Forge packages upgraded (api 8, kvs, llm 1, resolver 2,
  react 12), vitest 5. node-pty and @forge/teamwork-graph removed.
  `npm audit`: 0 findings (prosemirror-view override). iframe-resizer
  postinstall denied in allowScripts.
- Engine: conflict reconciliation (resolve when the issue changes), exception
  expiry, merge of synced decisions with in-app status changes, an
  "unavailable" state when the model fails, macro parsing for real Forge
  extension keys and `guestParams`.
- Storage per product solved by design: decisions sync from Confluence pages
  (connected on the project page, or labelled `tripwire-decisions`) into the
  installation that needs them. The PAY-16 bootstrap issue is no longer used.
- One-click sample register: the project page creates a labelled Confluence
  page with ten decision macros in a chosen space and connects it.
- UI Kit screens: issue panel, decision register (project page), decision
  macro with config form.
- Judge model: `claude-sonnet-5-5` (Sonnet 4.5 is deprecated on Forge).
- Rovo agent prompt moved to `agent/prompt.txt`; `rovo:mcp` exposes four read
  tools; `app.rovo` metadata added (required from 5 Jan 2027).
- Cut: Bitbucket, Confluence page checks, Teamwork Graph write-back, seed
  script.
- Docs: README, SKILL.md, architecture, docs/submission (TESTING, DEPLOY_CHECKLIST,
  DEVPOST, VIDEO_SCRIPT), docs/judges-setup.md. JUDGING_SELF_CHECK after live test.
- Code review (claude-sonnet-5-5): 36 findings. Fixed in commit "Fix code
  review findings": governance checks as the user, context-derived issue and
  project keys, evidence gate limits, fenced system prompt, LLM timeout and
  concurrency, supersede scope inheritance, duplicate ids, disconnect
  cleanup, id validation, no-register status, expiry validation, label
  discovery removed, UI error states. Accepted and documented: free-text
  owner (admins approve), trusted "complies", Rovo from Confluence sees an
  empty store.

Evidence: `npx tsc --noEmit` clean; `npx vitest run` 59/59.

## Done (20 Dec, later)

- Private repo https://github.com/mukeshkbj/tripwire, pushed.
- Forge auth: `forge login` cannot persist on MMHV (credential file cannot be
  secured). Each command runs with FORGE_EMAIL/FORGE_API_TOKEN from the T3
  secret files via scratchpad `fg.sh`. Delete those files at the end.
- `forge lint` clean. Deployed development v6.0.0 (Runs on Atlassian
  eligible); Jira and Confluence installs upgraded to v6.
- Mock judge (claude-sonnet-5-5): T7 D7 I6 Inn7 P5; lead with Rovo Agents.
  Applied: semantic shortlist fallback, conflict comment, user-context sync,
  wording. 64 tests.

## Remaining

1. Node 24.22+ so Forge CLI 16.2 runs. Global CLI is now 16.2. winget upgrade
   of system Node is pending (likely a UAC prompt). Portable fallback:
   `C:\Users\mukes\tools\node-v24.22.3-win-x64\node.exe` +
   `C:\Users\mukes\bin\npm-global\node_modules\@forge\cli\out\bin\cli.js`.
   CLI 16 `forge lint` needs login.
2. User: `forge login`.
3. Deploy to development, install in Jira and Confluence on
   one-atlas-bjfw.atlassian.net, then verify in a browser and take screenshots:
   - macro config form writes `guestParams` as expected (sample ADF matches);
   - sample register creation and sync; `canGovern` (mypermissions as user);
   - Rovo action context shape: where the caller accountId arrives;
   - issue trigger -> conflict on the panel; re-check; exception request and
     approval;
   - Rovo agent in Jira and in Confluence (which storage does it see?);
   - `rovo:mcp` tool names and external connection.
4. Production deploy, distribution sharing, installation link (user).
5. Submission docs: DEVPOST, TESTING, VIDEO_SCRIPT, DEPLOY_CHECKLIST,
   JUDGING_SELF_CHECK; `docs/judges-setup.md`.
6. Independent reviews (code; mock judge) on claude-sonnet-5-5; fix findings.
7. GitHub repo (ask before making it public), push.

## Platform facts (verified earlier, do not relearn)

- Forge storage is per product installation.
- Confluence trigger payload uses `content.id`.
- v2 `GET /pages/{id}` needs granular `read:page:confluence`.
- The app user cannot read pages in some spaces; a dedicated space works.
- Major version bumps need `forge deploy` then `forge install --upgrade`.
- `webtrigger` makes the app ineligible for Runs on Atlassian.
- Function keys are at most 23 characters; module keys share one namespace.
- `jira:issuePanel` needs `icon: resource:<key>;<file>`.
