# Tripwire

Tripwire checks new Jira work against the decisions your team already made.

Teams record decisions in Confluence: "no new datastores without platform
review", "no PII in logs", "external APIs go through the gateway". Months later,
someone files a story that breaks one, and nobody notices until review or
production. Tripwire reads those decisions and flags the conflict on the Jira
issue when it is created, with the rule, the owner and the exact words that
tripped it. It warns and never blocks.

Built on Atlassian Forge for Codegeist 2026 (Apps for Software Teams).

![The Tripwire issue panel flags a Redis story against decision DEC-9, quoting the story](docs/images/issue-panel.png)

| Decision register in Jira | Decisions in Confluence |
| --- | --- |
| ![Tripwire Decisions project page listing ten decisions](docs/images/register.png) | ![Tripwire Decision macros on a Confluence page](docs/images/confluence-macro.png) |

## How it works

1. **Record.** A decision is a **Tripwire Decision** macro on a Confluence page:
   id, rule, owner, status and scope (projects, components, labels,
   dependencies, file paths, keywords).
2. **Sync.** The **Tripwire Decisions** project page in Jira connects one or
   more decision pages, or creates a sample register in one click.
3. **Check.** When an issue is created or its summary, description, labels or
   components change, Tripwire:
   - finds the decisions whose scope matches (deterministic index, no AI).
     Projects, components and labels come from the issue fields; dependencies,
     file paths and keywords are matched in the issue text;
   - asks the Forge-hosted Claude model to judge each candidate, quoting the
     words of the issue that conflict;
   - downgrades any "conflict" whose quote does not appear in the issue text
     to "needs a look", and drops the unsupported quote.
4. **Surface.** The **Tripwire** issue panel shows the verdict, rule, evidence,
   owner and a link to the decision. If the model cannot run, the panel says
   "Check unavailable" instead of showing a false "clear".
5. **Resolve.** Change the issue (the conflict resolves on the next check), or
   request an exception with a reason and an end date. A Jira admin or project
   admin approves it on the project page. Expired exceptions reopen in the
   daily rescan.
6. **Ask.** The **Tripwire** Rovo agent answers "is it OK to add Redis to
   payments?" with the decision, the owner and the options. The same actions
   are exposed as `rovo:mcp` tools for coding agents (see `SKILL.md`).

## Forge modules

| Module | Purpose |
| --- | --- |
| `macro` (UI Kit, with config) | Author and display a decision in Confluence |
| `jira:projectPage` (UI Kit) | Decision register: setup, decisions, conflicts, exception approval |
| `jira:issuePanel` (UI Kit) | Verdict and evidence on each issue, re-check, exception request |
| `trigger` | Check issues on create and on relevant edits |
| `scheduledTrigger` | Daily re-sync, exception expiry, re-check of open conflicts |
| `llm` | Forge-hosted Claude (`claude-sonnet-5-5`) judges each candidate decision |
| `rovo:agent` + 8 `action`s | Ask about decisions, request and approve exceptions, supersede decisions |
| `rovo:mcp` | Exposes the read actions to external MCP clients |

All data stays in Forge storage. The app has no egress and runs on Atlassian.

## Development

```sh
npm install
npm run check      # typecheck + unit tests (no site needed)
forge lint
forge deploy -e development
forge install -e development --site <site>.atlassian.net --product jira
forge install -e development --site <site>.atlassian.net --product confluence
```

The engine in `src/decisions` and `src/checks` is pure TypeScript with unit
tests. `docs/architecture.md` describes the layers. Judges: start at
`docs/submission/TESTING.md`.

## Licence

MIT
