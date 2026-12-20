import { describe, expect, it } from 'vitest';
import { parseDecision } from './parser';

describe('parseDecision', () => {
  it('parses a complete macro payload', () => {
    const d = parseDecision({
      id: 'DEC-9',
      title: 'No new datastores',
      rule: 'No new datastores without platform review',
      owner: 'maya',
      status: 'accepted',
      projects: 'PAY, PLAT',
      fileGlobs: 'services/payments/**',
      dependencies: 'redis, mongodb',
      reviewDate: '2027-03-01',
    });
    expect(d.scope.projects).toEqual(['PAY', 'PLAT']);
    expect(d.scope.dependencies).toEqual(['redis', 'mongodb']);
    expect(d.status).toBe('accepted');
    expect(d.version).toBe(1);
  });

  it('defaults status to proposed and accepts array fields', () => {
    const d = parseDecision({ id: 'DEC-1', title: 't', rule: 'r', owner: 'o', labels: ['a', 'b'] });
    expect(d.status).toBe('proposed');
    expect(d.scope.labels).toEqual(['a', 'b']);
  });

  it('rejects missing required fields', () => {
    expect(() => parseDecision({ id: 'X', rule: 'r', owner: 'o' })).toThrow('title');
    expect(() => parseDecision({ id: 'X', title: 't', owner: 'o' })).toThrow('rule');
    expect(() => parseDecision({ id: 'X', title: 't', rule: 'r' })).toThrow('owner');
  });

  it('rejects an unknown status', () => {
    expect(() => parseDecision({ id: 'X', title: 't', rule: 'r', owner: 'o', status: 'maybe' })).toThrow('status');
  });

  it('reads select values stored as { label, value }', () => {
    const d = parseDecision({ id: 'X', title: 't', rule: 'r', owner: 'o', status: { label: 'accepted', value: 'accepted' } });
    expect(d.status).toBe('accepted');
  });

  it('normalizes ids to upper case and rejects unsafe ids', () => {
    expect(parseDecision({ id: ' dec-9 ', title: 't', rule: 'r', owner: 'o' }).id).toBe('DEC-9');
    expect(() => parseDecision({ id: 'DEC/9', title: 't', rule: 'r', owner: 'o' })).toThrow('invalid decision id');
    expect(() => parseDecision({ id: '', title: 't', rule: 'r', owner: 'o' })).toThrow('invalid decision id');
  });
});
