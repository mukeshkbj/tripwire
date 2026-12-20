# Testing Tripwire on a new site

This guide starts from an empty Atlassian Cloud site. It takes about ten
minutes. Every step uses demo data only.

## What you need

- An Atlassian Cloud site with Jira and Confluence, where you are a site admin.
  Changing the register needs Jira admin rights. Approving exceptions needs
  Jira admin or project admin rights.
- Rovo on the site, for step 6 only.
- The installation link from the Devpost entry: [install Tripwire](https://developer.atlassian.com/console/install/cd624c65-7f9e-4d39-9325-457be1b51633?signature=AYABeLQ0pKltYb190C6MoFwqq3QAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBcI1oNJdrvRIPmEky71%2F8owAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJm2HdOhk%2Flo6hVdFAIBEIA7tC3gxtOK3MIfdjS9BlRTw%2BfGDLFKf5NmTTZOW4aIxhE5UN%2FghFD05ZkVssIdgc65oQtFW0jkX32NQZ4AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE6L4vNoS88e62ve8u2Zy6mAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM%2B2MCZEwoRFpqFzNqAgEQgDu90H0OwAWkqYfJGIqUZfFrII8YMnHyEUPCUp4kUDgJlnj%2BRUmCDAbRSdmMT921Ud5ZqikwIrID1i6hlQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAbpdFj6HRvkjtS859SF%2FYPIAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzCumwWmtNrSHo6My4CARCAO0XEQY%2Bcm5PDq4vLAExf%2BuNbgflDFWhlWq5wmTELPoFV73ZDvX3iOSKIciplG9ivieovtVEzOHWBTGQnAgAAAAAMAAAQAAAAAAAAAAAAAAAAAP9N3sX0K%2Frf5Segl8zgxuj%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKUH6VCg9oufIXJccccGXN6ucwzWusfYPTneBqy2mWtGI2cI3EbAdJurUXRpWT7bFIVdpOrvxUu7ZuRIdABUxVKEgc%3D&product=jira&product=confluence)

## 1. Install the app in Jira and in Confluence

1. Open the installation link.
2. Pick your site and **Jira**. Approve the permissions.
3. Open the installation link again. Pick the same site and **Confluence**.
   Approve the permissions.

Tripwire needs both installations: decisions live in Confluence, and checks
run in Jira.

## 2. Prepare a Jira project and a Confluence space

1. In Jira, create a project (any template, any key). The examples below use
   the key `PAY`.
2. In Confluence, make sure one space exists that you can edit. A new site
   usually has one. If not, create a space.

## 3. Create the sample decision register

1. In Jira, open your project. Open the **Tripwire Decisions** tab in the
   project's top navigation. (If the tabs do not fit, it is under **More**.)
2. The page shows **Connect your decision register**. Under **Start with a
   sample register**, choose your Confluence space.
3. Click **Create sample register**. If Jira asks for access to Confluence on
   your behalf, click **Allow access**, then click the button again.
4. After a few seconds the page shows ten decisions, DEC-1 to DEC-10.
   DEC-9 is "No new datastores without platform review". DEC-10 is
   **Proposed**, so it is not enforced yet.

Optional: open the **Sources** tab and the new Confluence page. Each decision is
a **Tripwire Decision** macro. Edit one to see the configuration form.

## 4. Trip a decision

1. In the Jira project, create a story:
   - Summary: `Cache payment lookups in Redis`
   - Description: `Add a Redis cache in services/payments to speed up provider lookups.`
2. Within about 30 seconds Tripwire adds a comment to the story: "this issue
   may conflict with DEC-9", with the rule, the quoted words and a link to the
   decision.
3. Open the Tripwire panel: under the issue title, click the **View app
   actions** button (the hexagon icon), then **Tripwire**. Jira keeps the panel
   open on that issue after the first time.
4. The panel shows **Conflicts with a decision**: DEC-9, the rule, why it
   conflicts, the quoted words "Add a Redis cache in services/payments" and the
   owner. If it says **Not checked yet**, click **Check again**.

To see a clean result, create a second story: summary `Tidy payments README`,
description `Fix typos and update the setup section of the payments service
README.` Tripwire adds no comment, and the panel says no recorded decision
covers it.

## 5. Request and approve an exception

1. In the story panel, click **Request an exception**. Enter a reason. The
   end date is optional. Click **Request exception**.
2. Open **Tripwire Decisions**, tab **Conflicts**. The row shows the reason and
   who asked. Click **Approve**. The open-conflict count drops by one.
3. Reload the story. The panel header says **Covered by an exception** and the
   card says **Exception approved**.

To see a conflict resolve instead, create another story like the one in step
4. Edit its summary and description so neither mentions Redis, then click
**Check again**.

## 6. Ask the Rovo agent

1. In Jira, click **Ask Rovo**, open the agent menu next to **Rovo**, search
   `Tripwire` and pick **Tripwire (Jira)**. The list also shows **Tripwire
   (Confluence)** because the app is installed in both products. Use the Jira
   one: it reads the decisions and conflicts that Jira stores.
2. Ask: `Is it OK to add Redis to the payments service?`
   The agent cites DEC-9, the rule, the owner and the decision link, and
   offers the options.
3. Ask: `Which decisions have open conflicts?`

## 7. Optional: MCP for coding agents

1. In Atlassian Administration, go to **Apps > Sites > your site > Connected
   apps**, open Tripwire, and enable external MCP access.
2. In Claude Code (or another MCP client), add
   `https://mcp.atlassian.com/forge/cd624c65-7f9e-4d39-9325-457be1b51633`
   as an HTTP MCP server. Approve the OAuth consent for your site.
3. Ask the agent to check "add a Redis cache to payments" with Tripwire.
   `SKILL.md` in the repository tells coding agents when to call the tools.

## Troubleshooting

- **The register says some pages could not be read.** The Tripwire app user
  needs view access to the space. In the space settings, give the Tripwire app
  view permission, then click **Sync from Confluence**.
- **The panel says "Check unavailable".** The Forge-hosted model did not
  answer. Click **Check again** after a minute. Tripwire never shows this as
  clear.
