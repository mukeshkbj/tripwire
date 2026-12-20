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

## Done (20 Dec, live test on one-atlas-bjfw, development v6.x)

Verified in the browser:

- Register page: setup screen; sample register in space TW (page 13336577);
  10 decisions sync; Decisions, Conflicts and Sources tabs.
- Issue trigger: new story PAY-22 (Redis) gets a DEC-9 conflict and an
  automatic Jira comment within 30 s. PAY-23 (README) gets no comment.
- Issue panel: conflict card with reason and quote; Check again; exception
  request; approval on the register; header "Covered by an exception".
- Confluence macros render with status, scope chips and owner.
- Rovo agent "Tripwire (Jira)": answers with decision id, rule, owner, link
  and the options. The agent is listed twice (Jira and Confluence installs).

Fixed during the live test:

- Judge prompt: review-gated rules without a named approval are conflicts
  (the model said "unclear" before).
- UI Kit text inputs are uncontrolled (controlled ones dropped keystrokes).
- Date picker placeholder, table column widths, panel header for excepted
  conflicts, panel copy "Tripwire Decisions tab".
- Stale conflicts on PAY-17..21 re-checked; DEC-2 noise gone.

Docs: TESTING (live steps), VIDEO_SCRIPT (3:00), JUDGING_SELF_CHECK (scores
8/7/7/7/6), README screenshots in docs/images. Forge credential files deleted.

Evidence: `npm run check` 64/64 tests, typecheck clean; `forge install list`
shows both development installs up to date.

## Done (20 Dec, evening)

- Repo public: https://github.com/mukeshkbj/tripwire (history scanned: no
  secrets, noreply identities). PRIVACY.md added.
- Production v2.0.0 deployed; distribution "Sharing with anyone" for Jira and
  Confluence; installation link in README, DEVPOST and TESTING.
- Forge credential files deleted again.

## Review fixes and video (2026-12-20 evening)

- Codex review fixes committed (d5942c6): register changes need Jira admin;
  a failed shortlist keeps conflicts open; glob `?` escaped; replacement ids
  validated; approval needs a pending, unexpired request; duplicate pending
  requests refused; register lists only conflicts the viewer can open; agent
  confirms before request-exception; on-issue-event timeout 120 s. 70 tests.
- NOT yet deployed: the credential request timed out. Development and
  production still run the previous build.
- Demo video: demo/tripwire-demo.mp4 (2:51, 1920x1080, H.264/AAC), built by
  `python demo/build.py` from demo/shots (live dev site, PAY-24 created for
  it) with the Windows "Hazel" SAPI voice.
- YouTube: uploaded as a private draft "tripwire demo" on the signed-in
  channel, then stopped at "Verify that it's you". Not public, no URL yet.

## Remaining (need the user)

1. Finish YouTube: verify the account, then set the draft (or a new upload of
   demo/tripwire-demo.mp4) to the title in the brief, "Not made for kids",
   Public; put the URL in DEVPOST.md in place of [VIDEO_URL].
2. Redeploy development and production with the review fixes (needs Forge
   credentials).
3. Submit on Devpost from the user's account, using DEVPOST.md.
4. Confirm the official judging criteria names in JUDGING_SELF_CHECK.md.

Not verified live: `rovo:mcp` external connection (needs an admin toggle);
exception expiry reopening (unit-tested only).

## Platform facts (verified earlier, do not relearn)

- Forge storage is per product installation.
- Confluence trigger payload uses `content.id`.
- v2 `GET /pages/{id}` needs granular `read:page:confluence`.
- The app user cannot read pages in some spaces; a dedicated space works.
- Major version bumps need `forge deploy` then `forge install --upgrade`.
- `webtrigger` makes the app ineligible for Runs on Atlassian.
- Function keys are at most 23 characters; module keys share one namespace.
- `jira:issuePanel` needs `icon: resource:<key>;<file>`.
