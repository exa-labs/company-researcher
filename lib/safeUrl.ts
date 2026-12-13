/**
 * Returns the URL only if it is an absolute http(s) URL, otherwise undefined.
 *
 * Links in this app point at third-party pages returned by search results.
 * React 18 renders `javascript:` and other schemes in href as-is, so every
 * externally sourced href goes through this check.
 */
export function safeHref(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}
