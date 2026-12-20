# Video script (target 3:00, limit 4:30)

Record at 1920x1080 in a browser at 110% zoom. Narration is in quotes.

Before recording:

- Create the sample register (TESTING.md step 3).
- Close the Rovo and Confluence intro pop-ups once, so they do not appear on
  camera.
- Open the Tripwire panel on any issue once, so Jira shows it by default.
- Keep the Redis story text in the clipboard.

## 0:00 to 0:25: the problem

Screen: the Confluence sample register, DEC-9 macro in view.

"This is a payments team's decision register. DEC-9: no new datastores without
platform review. The team agreed it months ago. Today a product manager writes
a story to cache payment lookups in Redis. Nobody remembers DEC-9, and platform
finds out in code review, or in an incident. Tripwire catches it when the work
is written down."

## 0:25 to 0:45: setup

Screen: the Tripwire Decisions tab in the Jira project, Decisions table.

"Each decision is a Tripwire Decision macro in Confluence: a rule, an owner, a
status and a scope. Setup is one click: pick a space and create the sample
register. Tripwire syncs the decisions into Jira. DEC-10 is still proposed, so
it is not enforced."

## 0:45 to 1:40: the trip

Screen: create the story in Jira. Wait for the comment. Open the panel.

Summary: `Cache payment lookups in Redis`.
Description: `Add a Redis cache in services/payments to speed up provider lookups.`

"I create the story. Within seconds Tripwire comments: this may conflict with
DEC-9, with the rule, the owner and the words from the story.

The panel explains it. A deterministic index picks the decisions whose scope
matches. Then the Forge-hosted Claude model judges each one, and it must quote
the story. If the quote is not in the story, Tripwire drops the conflict. If the
model cannot run, the panel says 'check unavailable', never 'clear'."

Cut to the clean story `Tidy payments README`: no comment, no conflict (3
seconds).

## 1:40 to 2:15: resolve it

Screen: Request an exception on the Redis story; the Conflicts tab; Approve;
back to the story.

"Tripwire warns. It never blocks. The team can change the plan, or ask for an
exception. A project admin approves it on the register, and the story shows it
is covered. Exceptions can end on a date; the daily rescan reopens them."

## 2:15 to 2:45: the Rovo agent

Screen: Ask Rovo, agent menu, **Tripwire (Jira)**.

Ask: `Is it OK to add Redis to the payments service?`

"Developers can ask the Tripwire agent in Rovo before they write the story. It
runs the same check, cites DEC-9, the rule and the owner, and lists the
options. Its read tools are also exposed over MCP, so coding agents can check a
plan before they write code."

## 2:45 to 3:00: close

Screen: the register, Conflicts tab.

"Tripwire: decisions recorded in Confluence, checked in Jira, explained by
Rovo. One Forge app, no external services, and the model runs on Atlassian."

## Shot checklist

- [ ] Sample register page in Confluence with DEC-9 visible
- [ ] Register Decisions tab with DEC-10 proposed
- [ ] Story created live; Tripwire comment appears
- [ ] Panel flags DEC-9 with the quote and the reason
- [ ] Clean second story
- [ ] Exception request, approval, "Covered by an exception" on the story
- [ ] Rovo answer citing DEC-9
