# Judging self-check

Scores are 1 to 10, from the live development install on 20 Dec 2026. The
five criteria are the ones the mock judge used. Before submitting, compare
them with the official Codegeist 2026 judging criteria and rename them where
they differ.

Earlier mock-judge scores (before the live-test fixes): Technical 7, Design 7,
Impact 6, Innovation 7, Presentation 5.

## Technical execution: 8

Evidence:

- One Forge app across Jira, Confluence and Rovo: a project page, an issue
  panel, a Confluence macro with a configuration form, an issue trigger, a
  daily scheduled rescan, 8 Rovo actions, a Rovo agent and an MCP server.
- The engine is plain TypeScript with 64 unit tests. `npm audit` reports 0
  findings.
- The check is tested live: a new Redis story got a DEC-9 conflict and an
  automatic Jira comment within 30 seconds. A README story got no comment and
  no conflict.
- Failure handling: the evidence gate drops any conflict whose quote is not in
  the issue. A model failure shows "check unavailable", never "clear".

Risks:

- The verdict comes from an LLM. The live run needed one prompt fix: the model
  rated a review-gated rule as "unclear" until the prompt said that approvals
  are recorded as exceptions.
- No precision or recall numbers. There is no evaluation set.

## Design and user experience: 7

Evidence:

- Native UI Kit screens that look like Jira: lozenges, a dynamic table and
  tabs. The tables were checked in screenshots.
- First run is one click: pick a space, create the sample register. Ten
  decisions sync in a few seconds.
- Warn, never block. Each conflict shows the rule, why it conflicts, the
  quoted words and the owner.

Risks:

- Jira collapses the issue panel until the user clicks **View app actions**
  once per issue. The automatic comment covers discovery.
- The Rovo agent appears twice ("Tripwire (Jira)" and "Tripwire
  (Confluence)"). Only the Jira one has data. TESTING.md says this.

## Impact: 7

Evidence:

- The problem is common: architecture decisions are written once and then
  forgotten. Coding agents make it worse because they rarely read ADR pages.
- The same check serves three audiences: the issue author (panel and comment),
  the platform owner (register and exceptions) and agents (Rovo and MCP).

Risks:

- Value depends on a team writing decisions as macros. The sample register
  shows the format, but there is no import from existing ADR pages.

## Innovation: 7

Evidence:

- Decisions are checked at the moment work is written down, not at code
  review.
- Evidence-gated LLM verdicts: a conflict needs a verbatim quote from the
  issue.
- Exceptions with an end date reopen by themselves through the daily rescan.

Risks:

- "LLM checks text against rules" is a known pattern. The difference is the
  decision lifecycle around it.

## Presentation: 6 (expected 7 once the video exists)

Evidence:

- TESTING.md walks a judge from an empty site to a conflict in about ten
  minutes. Each step was run live.
- The video script is 3:00, cut to the flow that works on camera.

Risks:

- The video, the installation link and the public repo do not exist yet.
- The README has no screenshots.

## Highest-value work left

1. Record the video (VIDEO_SCRIPT.md).
2. Production deploy, installation link and public repo, after the user's
   approval (DEPLOY_CHECKLIST.md).
3. Add 3 screenshots to the README: the register, the panel with the DEC-9
   conflict, and the Rovo answer.
