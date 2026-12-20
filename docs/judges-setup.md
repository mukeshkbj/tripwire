# Tripwire — judge setup

## What this is

Tripwire enforces team decisions. Decisions authored in Confluence become typed
objects; Jira stories, Bitbucket PRs, Confluence pages, and AI coding agents are
checked against them. Conflicts surface where the work happens, with citations.

## Install

1. Open the distribution link provided in the Devpost entry on a site where you
   are an admin (a seeded test site link is provided separately).
2. Approve the requested scopes. Tripwire only writes app storage and Teamwork
   Graph objects — it never edits issues or pages.
3. Enable the Teamwork Graph connector for the app: Apps → Manage apps →
   Tripwire → Configure → create a connection (any name). The connection id is
   stored by the app automatically on first write.

## Try it (5 minutes)

1. In Jira, open the **Tripwire Decisions** project page — the seeded register
   shows DEC-1…DEC-10, with DEC-9 "No new datastores without platform review."
2. Create a story in project PAY: "Cache payment lookups in Redis." The Tripwire
   issue panel flags DEC-9 with the quoted evidence and the owner.
3. In Rovo chat, ask the **Tripwire** agent: "Is it OK to add Redis to the
   payments service?" — it answers with the decision, owner, and link.
4. From an MCP-compatible client (e.g. Claude Code), connect the app's MCP
   endpoint and call `check_against_decisions` with the same plan — same verdict.
5. In Bitbucket, open the seeded PR adding a Redis client — the Tripwire
   check warns there too.
6. Ask the agent "who owns this, and can I get an exception?" — it drafts the
   request; approve it on the register page, then watch the conflict close.

## Author a decision

Insert the **Tripwire Decision** macro on a Confluence page and fill the fields:
title, rule (one sentence), owner, scope (projects, components, labels, file
globs, dependencies, keywords), review date. Publish → the decision appears in
the register as `proposed`; confirm it to make it `accepted` and enforceable.

## Test site

A seeded site URL and test account are provided in the private Devpost fields.
Demo data only — no real company decisions.
