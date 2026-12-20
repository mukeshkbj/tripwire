import { describe, expect, it } from 'vitest';
import { parsePageRef } from './pageRef';

describe('parsePageRef', () => {
  it('accepts ids and the common URL shapes', () => {
    expect(parsePageRef(' 3670017 ')).toBe('3670017');
    expect(parsePageRef('https://x.atlassian.net/wiki/spaces/TW/pages/3670017/Team+decisions')).toBe('3670017');
    expect(parsePageRef('https://x.atlassian.net/wiki/spaces/TW/pages/edit-v2/3670017')).toBe('3670017');
    expect(parsePageRef('https://x.atlassian.net/wiki/pages/viewpage.action?pageId=3670017')).toBe('3670017');
  });

  it('rejects anything else', () => {
    expect(parsePageRef('https://x.atlassian.net/wiki/spaces/TW')).toBeNull();
    expect(parsePageRef('')).toBeNull();
  });
});
