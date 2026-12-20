import { describe, expect, it } from 'vitest';
import { extractDecisionParams } from './macroParams';

const macro = (extensionKey: string, parameters: Record<string, unknown>) => ({
  type: 'extension',
  attrs: { extensionKey, parameters },
});

describe('extractDecisionParams', () => {
  it('reads guestParams from a real Forge macro key', () => {
    const adf = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'intro' }] },
        macro('abc/def/static/tripwire-decision-macro', { guestParams: { id: 'DEC-9', title: 't', rule: 'r', owner: 'o' } }),
      ],
    };
    expect(extractDecisionParams(adf)).toMatchObject([{ id: 'DEC-9', title: 't', rule: 'r', owner: 'o' }]);
  });

  it('accepts the bare key with flat parameters and ignores other macros', () => {
    const adf = {
      type: 'doc',
      content: [macro('tripwire-decision-macro', { id: 'DEC-1', rule: 'r' }), macro('abc/def/static/other', { id: 'X' })],
    };
    expect(extractDecisionParams(adf).map((d) => d.id)).toEqual(['DEC-1']);
  });

  it('skips macros without an id', () => {
    const adf = { type: 'doc', content: [macro('tripwire-decision-macro', { guestParams: { title: 't' } })] };
    expect(extractDecisionParams(adf)).toEqual([]);
  });

  it('finds inline and bodied macros too', () => {
    const adf = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'inlineExtension', attrs: { extensionKey: 'tripwire-decision-macro', parameters: { id: 'DEC-2' } } }] },
        { type: 'bodiedExtension', attrs: { extensionKey: 'tripwire-decision-macro', parameters: { id: 'DEC-3' } } },
      ],
    };
    expect(extractDecisionParams(adf).map((d) => d.id)).toEqual(['DEC-2', 'DEC-3']);
  });
});
