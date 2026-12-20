/**
 * Seed the demo tenant: ~10 decisions (incl. DEC-9), one conflicting Jira
 * story, one conflicting PR description, one compliant counter-example.
 * Usage: BASE_URL=.. EMAIL=.. API_TOKEN=.. npx tsx scripts/seed-demo.ts
 */

const BASE = process.env.BASE_URL ?? 'https://yourtenant.atlassian.net';
const AUTH = Buffer.from(`${process.env.EMAIL}:${process.env.API_TOKEN}`).toString('base64');

const HEADERS = {
  Authorization: `Basic ${AUTH}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

async function createPage(title: string, bodyAdf: object, spaceId: string) {
  const res = await fetch(`${BASE}/wiki/api/v2/pages`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({
      spaceId,
      status: 'current',
      title,
      body: { representation: 'atlas_doc_format', value: JSON.stringify(bodyAdf) },
    }),
  });
  if (!res.ok) throw new Error(`createPage ${title}: ${res.status} ${await res.text()}`);
  return (await res.json()) as { id: string };
}

function decisionMacro(params: Record<string, string>) {
  return {
    type: 'extension',
    attrs: { extensionKey: 'tripwire-decision-macro', extensionType: 'com.atlassian.ecosystem', parameters: params },
  };
}

function para(text: string) {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

const DECISIONS: Record<string, string>[] = [
  { id: 'DEC-9', title: 'No new datastores without platform review', rule: 'Any new datastore, cache, or database technology requires platform team review before implementation.', owner: 'maya', status: 'accepted', projects: 'PAY', dependencies: 'redis, mongodb, cassandra, dynamodb', keywords: 'datastore, cache, database' },
  { title: 'No PII in logs', rule: 'Logs must not contain personal data: emails, names, addresses, payment details.', owner: 'sam', status: 'accepted', projects: 'PAY', keywords: 'log, logging, pii, personal data' },
  { title: 'All external APIs via gateway', rule: 'Outbound HTTP calls must route through the API gateway, never direct third-party calls.', owner: 'maya', status: 'accepted', components: 'api', keywords: 'http, api call, third-party, fetch' },
  { title: 'Postgres is the default database', rule: 'Use Postgres for relational data. Alternatives require an approved exception.', owner: 'maya', status: 'accepted', dependencies: 'mysql, sqlite, mariadb', keywords: 'database, relational' },
  { title: 'No client-side crypto', rule: 'Encryption happens server-side only; no crypto libraries in frontend bundles.', owner: 'sam', status: 'accepted', fileGlobs: 'ui/**, web/**', dependencies: 'crypto-js, bcryptjs' },
  { title: 'Deprecate legacy auth module', rule: 'Do not add new callers to services/auth-legacy; migrate to services/auth.', owner: 'lee', status: 'accepted', fileGlobs: 'services/auth-legacy/**' },
  { title: 'Weekly batch, not real-time sync', rule: 'Inventory sync runs as a weekly batch job, not a real-time pipeline.', owner: 'lee', status: 'accepted', labels: 'inventory', keywords: 'sync, real-time, webhook' },
  { title: 'Dark launch for payment flows', rule: 'New payment flows must ship behind a feature flag for one release cycle.', owner: 'maya', status: 'accepted', components: 'payments', keywords: 'feature flag, rollout' },
  { title: 'Retire jQuery', rule: 'No new usage of jQuery; use the design system components.', owner: 'sam', status: 'superseded', fileGlobs: 'ui/**', dependencies: 'jquery' },
  { title: 'TypeScript for new services', rule: 'New backend services are written in TypeScript, not Java.', owner: 'lee', status: 'accepted', fileGlobs: 'services/*/src/**', keywords: 'new service' },
];

async function main() {
  const spaceId = process.env.SPACE_ID;
  const projectKey = process.env.PROJECT_KEY ?? 'PAY';
  if (!spaceId) throw new Error('SPACE_ID env required');

  const content: object[] = DECISIONS.map((d) => decisionMacro(d));
  content.unshift(para('Tripwire decision register for the payments team.'));
  const page = await createPage('Team decisions — payments platform', { type: 'doc', version: 1, content }, spaceId);
  console.log(`decision page created: ${page.id}`);

  const issues = [
    { summary: 'Cache payment lookups in Redis', desc: 'Add a Redis cache in services/payments to speed up provider lookups.' },
    { summary: 'Log request payloads for debugging', desc: 'Capture full request bodies, including customer emails, in app logs.' },
    { summary: 'Improve in-memory cache hit rate', desc: 'Tune the existing in-process cache TTL for provider lookups. No new infrastructure.' },
  ];
  for (const i of issues) {
    const res = await fetch(`${BASE}/rest/api/3/issue`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          issuetype: { name: 'Story' },
          summary: i.summary,
          description: {
            type: 'doc',
            version: 1,
            content: [para(i.desc)],
          },
        },
      }),
    });
    const body = (await res.json()) as { key?: string };
    console.log(`issue ${res.ok ? body.key : `FAILED ${res.status}`}: ${i.summary}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
