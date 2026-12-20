import { MACRO_KEY } from './confluence/macroParams';

/** Sample register for a payments team. DEC-9 is the one the demo trips. */
export const SAMPLE_DECISIONS: Record<string, string>[] = [
  { id: 'DEC-1', title: 'Postgres is the default database', rule: 'Use Postgres for relational data. Any other relational database needs an approved exception.', owner: 'Maya (Platform)', status: 'accepted', dependencies: 'mysql, sqlite, mariadb', keywords: 'mysql, sqlite, mariadb' },
  { id: 'DEC-2', title: 'No PII in logs', rule: 'Logs must not contain personal data such as emails, names, addresses or payment details.', owner: 'Sam (Security)', status: 'accepted', keywords: 'log, logging, pii, personal data' },
  { id: 'DEC-3', title: 'External APIs go through the gateway', rule: 'Outbound calls to third-party APIs must route through the API gateway.', owner: 'Maya (Platform)', status: 'accepted', components: 'api', keywords: 'third-party, external api, webhook' },
  { id: 'DEC-4', title: 'No client-side crypto', rule: 'Encryption happens server-side only. Frontend bundles must not include crypto libraries.', owner: 'Sam (Security)', status: 'accepted', fileGlobs: 'web/**', dependencies: 'crypto-js, bcryptjs' },
  { id: 'DEC-5', title: 'Freeze the legacy auth module', rule: 'Do not add new callers to services/auth-legacy. Use services/auth.', owner: 'Lee (Identity)', status: 'accepted', fileGlobs: 'services/auth-legacy/**', keywords: 'auth-legacy, legacy auth' },
  { id: 'DEC-6', title: 'Inventory sync is a weekly batch', rule: 'Inventory sync runs as a weekly batch job, not as a real-time pipeline.', owner: 'Lee (Identity)', status: 'accepted', labels: 'inventory', keywords: 'real-time sync, streaming' },
  { id: 'DEC-7', title: 'Dark launch for payment flows', rule: 'New payment flows ship behind a feature flag for one release cycle.', owner: 'Maya (Platform)', status: 'accepted', components: 'payments', keywords: 'checkout flow, payment flow' },
  { id: 'DEC-8', title: 'No new jQuery', rule: 'Do not add new jQuery usage. Use the design system components.', owner: 'Sam (Security)', status: 'accepted', dependencies: 'jquery', keywords: 'jquery' },
  { id: 'DEC-9', title: 'No new datastores without platform review', rule: 'Any new datastore, cache or database technology needs platform team review before implementation.', owner: 'Maya (Platform)', status: 'accepted', rationale: 'Each new datastore adds on-call load, backup and compliance work.', dependencies: 'redis, mongodb, cassandra, dynamodb, memcached', keywords: 'redis, mongodb, datastore, new database, cache cluster' },
  { id: 'DEC-10', title: 'TypeScript for new services', rule: 'New backend services are written in TypeScript.', owner: 'Lee (Identity)', status: 'proposed', keywords: 'new service' },
];

export interface MacroIdentity {
  appId: string;
  environmentId: string;
  environmentType: string;
}

function decisionMacro(id: MacroIdentity, params: Record<string, string>, localId: string) {
  const extensionKey = `${id.appId}/${id.environmentId}/static/${MACRO_KEY}`;
  return {
    type: 'extension',
    attrs: {
      layout: 'default',
      extensionType: 'com.atlassian.ecosystem',
      extensionKey,
      text: 'Tripwire Decision',
      localId,
      parameters: {
        localId,
        extensionId: `ari:cloud:ecosystem::extension/${extensionKey}`,
        extensionTitle: 'Tripwire Decision',
        layout: 'default',
        forgeEnvironment: id.environmentType,
        render: 'native',
        guestParams: params,
      },
    },
  };
}

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

export function samplePageAdf(id: MacroIdentity) {
  return {
    type: 'doc',
    version: 1,
    content: [
      paragraph('Binding decisions for the payments platform. Tripwire checks new Jira work against every accepted decision on this page.'),
      ...SAMPLE_DECISIONS.map((d, i) => decisionMacro(id, d, `tripwire-sample-${i + 1}`)),
    ],
  };
}
