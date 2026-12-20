# Architecture

One Forge app, installed in Jira and Confluence. One check engine.

## Layers

| Layer | Files | Forge imports |
| --- | --- | --- |
| Engine | `src/decisions/*`, `src/checks/*`, `src/confluence/*` | none; unit-tested |
| Platform adapters | `src/api.ts`, `src/store.ts`, `src/forgeLlm.ts` | `@forge/api`, `@forge/kvs`, `@forge/llm` |
| Services | `src/sync.ts`, `src/checkAndRecord.ts`, `src/actions.ts` | through the adapters |
| Entry points | `src/triggers.ts`, `src/panels.ts`, `src/index.ts` | `@forge/resolver` |
| UI Kit screens | `src/frontend/*.tsx` | `@forge/react`, `@forge/bridge` |

## The check

`runCheck` in `src/checks/pipeline.ts`:

1. **Scope match.** `buildScopeIndex` indexes accepted decisions by project,
   component, label and dependency, plus file globs and keywords. A decision
   with an empty scope applies everywhere. A check reads only the candidates
   (typically 0 to 3), not the whole register.
2. **Verdict.** For each candidate, the Forge-hosted model (`JUDGE_MODEL` in
   `src/forgeLlm.ts`) returns `conflicts`, `complies` or `unclear`, a verbatim
   quote from the change and the clause it breaks. The prompt marks the issue
   text as untrusted data.
3. **Evidence gate.** A `conflicts` verdict whose quote is not in the change
   text, or that has low confidence, becomes `unclear`.
4. **Summary.** `summarizeOutcome` sets the headline status. A model failure
   or an unreadable reply makes that decision `unavailable`. The target is
   then reported as unchecked, and existing conflicts for that decision are
   left as they are.

`reconcileConflicts` writes the result: new findings open, findings that went
away resolve, and excepted or superseded conflicts stay as they are.

## Where decisions live

Forge storage is separate for each product installation: the Jira
installation cannot read what the Confluence installation stores. Tripwire
therefore treats Confluence pages as the source of truth and syncs them into
whichever installation needs them (`src/sync.ts`):

- Pages come from the project page's connected list, plus any page labelled
  `tripwire-decisions` (found by CQL). The sample register is labelled, so a
  Rovo call from either product finds it.
- Each sync re-reads the pages. `mergeIngested` keeps status changes made in
  the app (accept, supersede), bumps the version when a rule changes, and
  removes decisions deleted from a page.
- A check re-syncs when the last sync is older than ten minutes. The daily
  rescan always re-syncs.

Conflicts, exceptions and check runs are stored in the Jira installation,
where the checks run.

## Lifecycle

- **Exception.** Requested from the issue panel or Rovo with a reason and an
  optional end date. Approved on the project page or through Rovo. The
  approving account is recorded. `reopenExpired` reopens it after the end
  date.
- **Supersession.** Replaces a decision. Its open conflicts close as
  superseded.
- **Acceptance.** A proposed decision is not enforced until someone accepts
  it.

## Security

- No egress. The model is Forge-hosted, so the app keeps Runs on Atlassian.
- Issue and page text is wrapped as untrusted data in the judge prompt, and
  every conflict must quote that text.
- Reads use `asApp` so triggers can run. The sample page is created with
  `asUser`, so it lands only in a space the clicking user can edit.
- Warn, never block: Tripwire does not edit issues or pages.
