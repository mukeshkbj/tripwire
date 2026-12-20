# Deploy checklist

Run every command from the repository root in your own terminal.
Steps marked **(you)** need your Atlassian or GitHub account.

## 0. Tooling

- Node.js 24.22.1 or later (`node -v`). Forge CLI 16 refuses older versions.
- Forge CLI 16 or later: `npm install -g @forge/cli@latest`, then `forge --version`.

## 1. Verify locally

```sh
npm ci
npm run check
forge lint
```

Expect: typecheck clean, all tests pass, no lint errors.

## 2. Log in (you)

```sh
forge login
```

Use the Atlassian account that owns the app. Create an API token at
https://id.atlassian.com/manage-profile/security/api-tokens. Do not commit it.

## 3. Development deploy and test

```sh
forge deploy -e development --non-interactive
forge install -e development --site one-atlas-bjfw.atlassian.net --product jira --upgrade --non-interactive
forge install -e development --site one-atlas-bjfw.atlassian.net --product confluence --upgrade --non-interactive
```

If the deploy reports a major version change (new scopes or modules), approve
it and run the two `forge install ... --upgrade` commands. Use
`forge logs -e development --since 15m` to read function logs.

## 4. Production deploy

```sh
forge deploy -e production --non-interactive
```

## 5. Share the app (you)

1. Open https://developer.atlassian.com/console/myapps/ and choose **Tripwire**.
2. Open **Distribution**. Under **Distribution controls**, click **Edit**.
3. Select **Sharing**. Fill in the app details. Click **Save changes**.
4. Select **Jira** and **Confluence** as the products.
5. Copy the installation link. Paste it into `docs/submission/TESTING.md` and
   `docs/submission/DEVPOST.md` in place of `[INSTALL_LINK]`.

Do not add a licence to the manifest or submit a Marketplace listing before
judging ends: either one disables installation links.

## 6. Smoke test the link

Install from the link on a second site (or the dev site, production
environment) and follow `docs/submission/TESTING.md` steps 1 to 5.

## 7. Repository (you approve publishing)

```sh
gh repo create mukeshkbj/tripwire --private --source . --remote origin --push
```

Before judging, make it public:

```sh
gh repo edit mukeshkbj/tripwire --visibility public --accept-visibility-change-consequences
```

## 8. Video and Devpost (you)

- Record from `docs/submission/VIDEO_SCRIPT.md`. Upload to YouTube as Public.
- Paste `docs/submission/DEVPOST.md` into the Devpost form. Add the video,
  repository and installation links. Select **Apps for Software Teams**.
- Submit before Tue 22 Dec 2026 20:00 UK (12:00 PT). Check for the
  submitted banner.
