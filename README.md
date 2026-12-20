# Tripwire

Decision guardrails for Atlassian teams. Teams record decisions in Confluence —
"no new datastores without platform review", "no PII in logs" — and Tripwire
checks new work against them: Jira stories, Bitbucket PRs, spec pages, and AI
coding agents via MCP.

Built on Forge for Codegeist 2026.

## What it does

- **Tripwire Decision macro** (Confluence): authors a decision as typed fields —
  rule, scope, owner, status, review date.
- **Check engine**: deterministic scope matching (projects, components, labels,
  file globs, dependencies, keywords) plus an evidence-gated LLM verdict —
  `conflicts / complies / unclear`, always with a quoted citation.
- **Surfaces**: Jira issue panel, Bitbucket PR check, decision register
  (Jira project page), Rovo agent, `rovo:mcp` tools + `SKILL.md` for IDE agents.
- **Resolution**: exceptions with reason and expiry; supersession chains that
  auto-close stale conflicts.
- **Teamwork Graph**: Decision and Conflict objects are written back so any
  agent can query them.

## Dev

```sh
npm install
npm test          # engine unit tests (no tenant needed)
npm run typecheck
forge deploy      # requires forge CLI + a dev site
forge install
```

Seed a demo tenant: `BASE_URL=.. EMAIL=.. API_TOKEN=.. SPACE_ID=.. npx tsx scripts/seed-demo.ts`

## Status

Phase 1 scaffold: engine + tests complete; Forge layer written pending
platform spikes (see `progress.md`). Manifest is provisional until `forge lint`
runs on a registered app.
