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
   component and label (from the issue fields). Dependencies and keywords
   match as whole words in the issue text, and file globs match path-like
   tokens in it (`filePathsIn`). A decision
   with an empty scope applies everywhere. A check reads only the candidates
   (typically 0 to 3), not the whole register.
2. **Verdict.** For each candidate, the Forge-hosted model (`JUDGE_MODEL` in
   `src/forgeLlm.ts`) returns `conflicts`, `complies` or `unclear`, a verbatim
   quote from the change and the clause it breaks. The rules are in the
   system message; the issue text is fenced with a per-call marker that is
   stripped from the text, and truncated to 4,000 characters. At most three
   calls run at once, each with a 15-second limit.
3. **Evidence gate.** A `conflicts` verdict becomes `unclear` unless its
   quote (8 to 200 characters) appears in the change text and the model is
   confident. A rejected quote is dropped.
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

- Pages come from the list connected on the project page. The register is
  shared by every project, so only Jira admins change the list, and only with
  pages they can view.
- If two pages define the same id, the first connected page wins and the
  register shows a warning.
- Each sync re-reads the pages. `mergeIngested` keeps status changes made in
  the app (accept, supersede), bumps the version when a rule changes, and
  removes decisions deleted from a page.
- A check re-syncs when the last sync is older than ten minutes. The daily
  rescan always re-syncs.

Conflicts, exceptions, check runs and in-app status changes are stored in
the Jira installation, where the checks run. Use the Rovo agent from Jira:
opened from Confluence, it reads the Confluence installation's store, which
has no connected pages or conflicts.

## Lifecycle

- **Exception.** Requested from the issue panel or Rovo with a reason and an
  optional end date, by anyone who can see the issue. Approved on the project
  page or through Rovo by a Jira admin or an admin of the issue's project.
  The approving account is recorded. The owner field is free text, so
  Tripwire cannot restrict approval to the named owner. `reopenExpired` reopens it after the end
  date.
- **Supersession.** Replaces a decision. Its open conflicts close as
  superseded.
- **Acceptance.** A proposed decision is not enforced until an admin accepts
  it. The acceptance is kept in Jira; the macro on the page is not edited. If
  someone later changes the macro's status, the page wins.

## Security

- No egress. The model is Forge-hosted, so the app keeps Runs on Atlassian.
- Issue text is fenced as untrusted data in the judge prompt, and every
  conflict must quote it. A "complies" verdict is trusted, so a crafted issue
  could talk the model out of a conflict: Tripwire is an advisory check, not
  a control.
- Panel resolvers take the issue and project from the Forge context, not
  from the request. Changes to the register (pages, accepting and superseding
  decisions) need Jira admin permission, checked as the user. Approving an
  exception needs Jira admin or admin of the issue's project. The register
  lists only conflicts on issues the viewer can open.
- The Rovo read actions that list conflicts (`get-conflicts`, `get-decision`)
  return only conflicts on issues the calling user can open, checked as the
  user. The register page lists the conflicts of its own project.
- Reads use `asApp` so triggers can run. The sample page is created with
  `asUser`, so it lands only in a space the clicking user can edit.
- Warn, never block: Tripwire posts one comment on an issue when a conflict
  first opens, and never edits issue fields or pages.
