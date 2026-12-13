export const MAIN_PAGE_MAX_CHARS = 20_000;
export const SUBPAGES_MAX_CHARS = 40_000;

const TRUNCATION_MARKER = '\n[truncated]';

export function excerptPageContent(content: unknown, maxChars: number): string {
  const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2) ?? '';
  if (text.length <= maxChars) return text;

  return text.slice(0, maxChars - TRUNCATION_MARKER.length) + TRUNCATION_MARKER;
}
