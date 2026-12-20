# Tripwire privacy policy

Last updated: 20 December 2026.

Tripwire is an Atlassian Forge app. It runs entirely on Atlassian's Forge
platform. It sends no data to servers outside Atlassian.

## What Tripwire reads

- Confluence pages that a project admin connects as decision sources, and the
  Tripwire Decision macros on them.
- The summary, description, labels and components of Jira issues, when an
  issue is created or changed, or when someone asks for a check.
- Plans that users send to the Tripwire Rovo agent.

## What Tripwire stores

Tripwire stores the following in Forge app storage, inside your Atlassian site's
installation:

- Copies of the decisions from connected pages.
- Check results and conflicts: issue keys, decision ids, the quoted words from
  the issue, and the reason.
- Exception records: the reason, the end date, and the Atlassian account IDs of
  the person who asked and the person who approved.

Tripwire stores no names, email addresses or other profile data.

## AI processing

Issue text and decisions go to the Forge-hosted LLM (Atlassian's Forge LLM
service) to judge conflicts. The text stays on Atlassian's platform. It is not
used to train models.

## Comments

When Tripwire finds a new conflict, it posts one comment on the Jira issue.

## Deletion

Uninstall Tripwire to delete its app storage, as described in Atlassian's Forge
data retention rules. Comments that Tripwire posted stay on the issues until
someone deletes them.

## Contact

Open an issue at https://github.com/mukeshkbj/tripwire/issues.
