export const X_PROFILE_DOMAINS = ['x.com', 'twitter.com'];

export function normalizeXHandle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;

  const handle = value.trim().replace(/^@/, '');
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : undefined;
}

export function getXProfileHandle(value: string): string | undefined {
  try {
    const url = new URL(value);
    const domain = url.hostname.replace(/^(?:www|mobile)\./, '');
    if (!X_PROFILE_DOMAINS.includes(domain) || !['https:', 'http:'].includes(url.protocol)) {
      return undefined;
    }

    return normalizeXHandle(url.pathname.match(/^\/([^/]+)\/?$/)?.[1]);
  } catch {
    return undefined;
  }
}
