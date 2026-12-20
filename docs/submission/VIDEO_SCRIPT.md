# Video script (target 4:15, limit 4:30)

Record at 1920x1080 in a browser at 110% zoom. Before recording, create the
sample register and close other tabs. Keep the Redis story text in the
clipboard. Narration is in quotes.

## 0:00 to 0:35: the problem

Screen: the Confluence sample register, DEC-9 macro in view.

"This is a payments team's decision register. DEC-9: no new datastores
without platform review. Maya from platform owns it. The team agreed it in
March.

Now it is October. A product manager writes a story: cache payment lookups in
Redis. Nobody remembers DEC-9. The sprint starts, and platform finds out in
code review, or in an incident. Coding agents make this worse: they rarely read
the ADR page at all.

Tripwire connects recorded decisions to new work, at the moment the work is
written down."

## 0:35 to 1:05: who and how

Screen: the macro configuration form, then the Tripwire Decisions project page,
Decisions tab.

"Each decision is a Tripwire Decision macro in Confluence: a rule, an owner,
a status and a scope. Tripwire syncs them into Jira. Here is the register:
ten decisions, one still proposed, so it is not enforced yet. Setting this up
on a new site is one click: pick a space, create the sample register."

## 1:05 to 2:10: the trip

Screen: create the story in Jira. Open it. The Tripwire panel.

Summary: `Cache payment lookups in Redis`.
Description: `Add a Redis cache in services/payments to speed up provider lookups.`

"I create the story. Tripwire checks it in the background.

The panel says it conflicts with DEC-9. It shows the rule, the owner, a link to
the decision, and the exact words from this story that triggered it.

How does it decide? First, a deterministic index picks the few decisions whose
scope matches: here, the Redis dependency and datastore keywords. Then the
Forge-hosted Claude model judges each one, and it must quote the story. If the
quote is not in the story, Tripwire drops the conflict. If the model cannot
run, the panel says 'check unavailable', never 'clear'."

Show the second story `Tune the in-process cache TTL for provider lookups`
and its clean panel (5 seconds).

## 2:10 to 2:50: resolve it

Screen: Request an exception on the Redis story; then the Conflicts tab;
Approve; back to the story.

"Tripwire warns, it never blocks. The team can change the plan, or ask for an
exception. I give a reason and an end date. A project admin sees the request
on the register and approves it. The story now shows an approved exception until that
date. When the date passes, the daily rescan reopens the conflict."

## 2:50 to 3:50: the Rovo agent (bonus)

Screen: Rovo chat, Tripwire agent.

Ask: `Is it OK to add Redis to the payments service?`

"Developers ask the Tripwire agent in Rovo. It checks the plan with the same
engine and cites DEC-9, the rule and the owner, and it lists the options."

Ask: `Which decisions have open conflicts?`

"It reads conflicts, requests and approves exceptions, and supersedes old
decisions, through eight Forge actions. The same read actions are exposed
over MCP, so a coding agent can check a plan before it writes any code."

## 3:50 to 4:15: close

Screen: the register, Conflicts tab, then the README architecture table.

"Tripwire: decisions recorded in Confluence, checked in Jira, explained by
Rovo. One Forge app, no external services, the model runs on Atlassian. Next:
the same check for spec pages and pull requests."

## Shot checklist

- [ ] Sample register page in Confluence with DEC-9 visible
- [ ] Macro config form open on one decision
- [ ] Register Decisions tab with DEC-10 proposed
- [ ] Story created live; panel flags DEC-9 with evidence
- [ ] Clean second story
- [ ] Exception request, approval, approved state on the story
- [ ] Rovo answer citing DEC-9
