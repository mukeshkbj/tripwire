# Architecture

One Forge app. One check engine. Five surfaces: Confluence macro, Jira issue
panel, decision register (project page), Bitbucket PR surface, Rovo agent, and
MCP tools for IDE agents.

## The engine (pure TypeScript, no Forge imports)

`src/decisions/` — model, macro-parameter parser, scope index, supersession.
`src/checks/` — pipeline (normalize → scope match → LLM verdict → evidence gate),
prompt builder, evidence gate.

Scope matching is deterministic: each scope key indexes candidate decisions so a
check reads a few candidates (typically 0–3) instead of scanning the register.
The LLM only judges matched candidates and must return a verbatim quote; the
evidence gate downgrades any `conflicts` verdict whose quote is absent from the
change text, or marked low-confidence. Warn, never block.

## The Forge layer

- `src/store.ts` — KVS persistence for decisions, conflicts, exceptions, config.
- `src/checkAndRecord.ts` — runs the engine, dedupes and writes conflicts, and
  mirrors them to Teamwork Graph when a connection id is configured.
- `src/actions.ts` — the shared action API consumed by the Rovo agent, the
  `rovo:mcp` tools, the panels, and the register UI.
- `src/triggers.ts` — Jira/Confluence/Bitbucket event handlers + daily rescan.
- `src/panels.ts` — resolvers behind the three Custom UI surfaces.
- `src/graph.ts` — Teamwork Graph `setObjects` write-back (Decision and
  Conflict as document-type objects until custom types are confirmed).
- `src/forgeLlm.ts` — verdict provider behind the `VerdictLLM` interface;
  returns `unclear` until a Forge-hosted LLM is wired in the spike phase.

## Data flow

Author (macro) → parse → `proposed` → owner confirms → `accepted` → written to
Teamwork Graph. Change event → normalize → scope match → verdict → evidence
gate → Conflict stored + written to graph → surface card. Resolve via
exception (reason + expiry) or supersession (old conflicts auto-close).

## Security

No external egress. Viewer-permission filtering on every read path. Issue/diff
text is untrusted data in the judge prompt — never instructions. Exceptions
keep an audit trail (approver, reason, expiry).
