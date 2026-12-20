# Devpost entry: Tripwire

## Name

Tripwire

## Tagline

Your team decided this in March. Tripwire makes sure the next Jira story knows.

## Category

Apps for Software Teams

## Bonus prize

The Rovo agent bonus prize (rovo:agent with eight actions). Check the exact
prize name on the Devpost rules page before submitting.

## Links

- Video: https://youtu.be/5BotB3nu4iQ
- Repository: `https://github.com/mukeshkbj/tripwire`
- Installation link: [install Tripwire](https://developer.atlassian.com/console/install/cd624c65-7f9e-4d39-9325-457be1b51633?signature=AYABeLQ0pKltYb190C6MoFwqq3QAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBcI1oNJdrvRIPmEky71%2F8owAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJm2HdOhk%2Flo6hVdFAIBEIA7tC3gxtOK3MIfdjS9BlRTw%2BfGDLFKf5NmTTZOW4aIxhE5UN%2FghFD05ZkVssIdgc65oQtFW0jkX32NQZ4AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE6L4vNoS88e62ve8u2Zy6mAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM%2B2MCZEwoRFpqFzNqAgEQgDu90H0OwAWkqYfJGIqUZfFrII8YMnHyEUPCUp4kUDgJlnj%2BRUmCDAbRSdmMT921Ud5ZqikwIrID1i6hlQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAbpdFj6HRvkjtS859SF%2FYPIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzCumwWmtNrSHo6My4CARCAO0XEQY%2Bcm5PDq4vLAExf%2BuNbgflDFWhlWq5wmTELPoFV73ZDvX3iOSKIciplG9ivieovtVEzOHWBTGQnAgAAAAAMAAAQAAAAAAAAAAAAAAAAAP9N3sX0K%2Frf5Segl8zgxuj%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKUH6VCg9oufIXJccccGXN6ucwzWusfYPTneBqy2mWtGI2cI3EbAdJurUXRpWT7bFIVdpOrvxUu7ZuRIdABUxVKEgc%3D&product=jira&product=confluence)
- Test guide: paste the steps from `docs/submission/TESTING.md` into the
  Devpost testing instructions field.

## Inspiration

Engineering teams make decisions all the time: "no new datastores without
platform review", "no personal data in logs", "external APIs go through the
gateway". They write them down in Confluence, in ADRs and meeting notes. Then
the decisions go quiet. Six months later a story says "cache payment lookups
in Redis", a sprint goes into it, and the platform team finds out in code
review or in an incident.

The decision existed. Nobody connected it to the work in time. Coding agents
make this worse, because they rarely read the ADR page at all.

## What it does

Tripwire connects recorded decisions to new work, at the moment the work is
written down.

- **Decisions as Confluence macros.** Each decision is a Tripwire Decision
  macro with an id, a one-sentence rule, an owner, a status and a scope
  (projects, components, labels, dependencies, file paths, keywords).
- **Automatic checks in Jira.** When a story is created, or its summary,
  description, labels or components change, Tripwire checks it against the
  decisions in scope.
- **Every conflict quotes the story.** The issue panel shows the decision, the rule, the
  owner, a link to the decision, and the exact words of the story that
  conflict, and Tripwire posts one comment on the issue so the team sees it in
  the activity feed. If the model cannot quote the story, the finding is
  downgraded to "needs a look". The quote proves where the conflict is, not
  that the model judged it right: a human decides.
- **Warn, never block.** The team changes the plan, requests an exception
  with a reason and an end date, or supersedes the decision. A Jira admin or
  project admin approves exceptions on the register. Expired exceptions
  reopen.
- **A Rovo agent.** Ask "Is it OK to add Redis to the payments service?" and
  the Tripwire agent answers with the decision, the rule, the owner and the
  options. It can list conflicts, request and approve exceptions, accept
  proposed decisions and supersede old ones.
- **One-click setup.** On a new site, the Tripwire Decisions project page
  creates a sample register in Confluence with ten decisions and connects it.

## How we built it

Tripwire is one Forge app installed in Jira and Confluence. It uses UI Kit
for all three screens, so it looks and behaves like the products it extends.

The check is a three-stage pipeline:

1. **Deterministic scope match.** An index over the issue's project,
   components and labels, plus dependencies, file paths and keywords found in
   its text, selects the few decisions that could apply. When nothing
   matches, one model call shortlists decisions the story could affect in
   other words ("Valkey" is still a new datastore). In the sample register a story reaches zero to three
   candidates, so most decisions never reach the model.
2. **Forge-hosted LLM verdict.** `@forge/llm` (Claude Sonnet 5.5) judges each
   candidate and must quote the words of the issue that conflict. The rules
   sit in the system message, and the issue text is fenced as untrusted
   data.
3. **Evidence gate.** Any "conflicts" verdict whose quote is not in the issue
   text, or that has low confidence, is downgraded to "needs a look". If the
   model fails, the issue is marked "check unavailable", never "clear".

Forge storage is separate for each product, so Confluence stays the source of
truth. Decisions sync from the connected pages into the Jira installation,
and status changes made in the app survive each sync.

The engine is plain TypeScript with no Forge imports and 70 unit tests:
scope matching, the evidence gate, prompt fencing, reconciliation of
conflicts when an issue changes, exception expiry, supersession and sync
merging.

## How it meets the technical requirements

- Forge app, deployed on Atlassian's platform, integrating **Jira** and
  **Confluence**.
- Modules: `macro` (UI Kit, with configuration), `jira:projectPage`,
  `jira:issuePanel`, `trigger`, `scheduledTrigger`, `llm`, `rovo:agent`, eight
  `action`s and `rovo:mcp`.
- No egress: the model is Forge-hosted, and data stays in Forge storage. The
  app keeps the Runs on Atlassian status.

## Bonus: Rovo agent

The Tripwire agent is the conversational side of the guardrail. Its eight
actions call the same services as the issue panel and the register:

| Action | Verb | What it does |
| --- | --- | --- |
| check-against-decisions | GET | Judge a planned change without recording it |
| list-decisions | GET | The register with open conflict counts |
| get-decision | GET | One decision with its conflicts |
| get-conflicts | GET | Conflicts for an issue or a status |
| request-exception | CREATE | Ask the owner for an exception, with reason and end date |
| approve-exception | UPDATE | Approve it (admins only), recording the approving user |
| confirm-decision | UPDATE | Accept a proposed decision |
| supersede-decision | UPDATE | Replace a decision and close its conflicts |

The prompt makes the agent cite the decision id, rule and owner, treat issue
text as data, and report "unavailable" as unchecked. The write actions check
permissions as the calling user: approving an exception needs Jira admin or project
admin rights on the issue's project. Accepting and superseding decisions through
Rovo need Jira admin rights. The read actions return only conflicts on issues
the caller can open.
The read actions are also listed in a `rovo:mcp` module, with a `SKILL.md`
for coding agents (Preview; not part of this bonus claim).

## Challenges

- Forge storage is separate for each product. The first version needed a
  bootstrap Jira issue to pull decisions across. Syncing from Confluence into
  each installation removed that step.
- A model that is asked "does this conflict?" will sometimes say yes. The
  evidence gate makes every conflict prove itself with a quote.
- A failed model call must not look like a pass. "Unavailable" is a separate
  state in the engine, the panel and the agent.

## Accomplishments

- A story that breaks a decision is flagged with a citation shortly after it
  is created, on a site set up with one click.
- The check engine is unit-tested without a site; the Forge layer was
  verified on a live development site: the register, the issue trigger and
  comment, the exception flow and the Rovo agent's read answers. Exception
  expiry and the Rovo write actions are covered by unit tests only.

## What we learned

Decision records fail at the moment of use, not at the moment of writing.
The useful unit is not the document but the rule, its scope and its owner.

## What's next

- Check Confluence spec pages and pull requests with the same engine.
- Owner field as an Atlassian user, with notifications on new conflicts.
- Decision suggestions from meeting notes, proposed for an owner to accept.

## Built with

forge, forge-llm, rovo, ui-kit, jira, confluence, typescript, react, claude, vitest
