/** Page id from a bare id or any Confluence page URL (/pages/123/..., ?pageId=123). */
export function parsePageRef(input: string): string | null {
  const s = input.trim();
  if (/^\d+$/.test(s)) return s;
  const m = s.match(/\/pages\/(?:edit-v2\/)?(\d+)/) ?? s.match(/[?&]pageId=(\d+)/);
  return m ? m[1] : null;
}
