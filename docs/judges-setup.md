# Judge setup

The full install and test guide is
[`docs/submission/TESTING.md`](submission/TESTING.md). It starts from an empty
site and takes about ten minutes.

Summary:

1. Install the app from the installation link in Jira and in Confluence.
2. In a Jira project, open **Tripwire Decisions** and click **Create sample
   register**.
3. Create the story "Cache payment lookups in Redis". The Tripwire panel flags
   DEC-9 with the quoted evidence and the owner.
4. Request an exception on the issue and approve it on the project page.
5. Ask the Tripwire Rovo agent "Is it OK to add Redis to the payments service?"

Tripwire has no Bitbucket integration and does not write to Teamwork Graph.
