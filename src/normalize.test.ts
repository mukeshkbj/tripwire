import { describe, expect, it } from 'vitest';
import { filePathsIn, summarizeIssue } from './normalize';

describe('filePathsIn', () => {
  it('finds path-like tokens and trims trailing punctuation', () => {
    expect(filePathsIn('Add a Redis cache in services/payments/cache.ts, then update web/app.js.')).toEqual([
      'services/payments/cache.ts',
      'web/app.js',
    ]);
  });

  it('ignores plain words and URLs schemes stay out of scope', () => {
    expect(filePathsIn('Tune the cache TTL')).toEqual([]);
  });
});

describe('summarizeIssue', () => {
  it('joins summary and ADF description text', () => {
    const s = summarizeIssue({
      key: 'PAY-1',
      fields: {
        summary: 'Cache lookups',
        project: { key: 'PAY' },
        description: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'in services/payments' }] }] },
      },
    });
    expect(s).toMatchObject({ project: 'PAY', text: 'Cache lookups\nin services/payments', filePaths: ['services/payments'] });
  });
});
