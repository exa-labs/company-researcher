import { NextRequest, NextResponse } from 'next/server';

/**
 * Shared input guards for the API routes.
 *
 * Every route here spends a metered upstream credential (Exa, Anthropic,
 * YouTube, GitHub). These helpers keep request inputs to the shapes the UI
 * actually sends, so the routes cannot be used as general-purpose proxies,
 * and keep upstream error text out of responses.
 */

export class BadRequestError extends Error {}

const DEFAULT_MAX_BODY_BYTES = 16 * 1024;

export async function readJsonBody(
  req: NextRequest,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES
): Promise<Record<string, unknown>> {
  const declaredLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new BadRequestError('Request body too large');
  }

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > maxBytes) {
    throw new BadRequestError('Request body too large');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new BadRequestError('Invalid JSON body');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new BadRequestError('Invalid JSON body');
  }
  return parsed as Record<string, unknown>;
}

// A bare registrable hostname such as "exa.ai" or "news.example.co.uk", which
// is what the UI sends after normalising the user's input.
const DOMAIN_PATTERN =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

export function requireDomain(value: unknown, field = 'websiteurl'): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new BadRequestError(`${field} is required`);
  }
  const domain = value.trim().toLowerCase();
  if (!DOMAIN_PATTERN.test(domain)) {
    throw new BadRequestError(`${field} must be a domain name such as example.com`);
  }
  return domain;
}

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function requireText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new BadRequestError(`${field} is required`);
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new BadRequestError(`${field} is too long`);
  }
  if (CONTROL_CHARACTERS.test(text)) {
    throw new BadRequestError(`${field} contains invalid characters`);
  }
  return text;
}

/**
 * Serialises client-supplied page content for an LLM prompt and truncates it,
 * so a single request cannot push an unbounded prompt to the model.
 */
export function capForPrompt(value: unknown, maxChars: number): string {
  const text = JSON.stringify(value, null, 2) ?? '';
  return text.length > maxChars ? `${text.slice(0, maxChars)}\n[truncated]` : text;
}

export function errorResponse(error: unknown, publicMessage: string): NextResponse {
  if (error instanceof BadRequestError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(publicMessage, error);
  return NextResponse.json({ error: publicMessage }, { status: 500 });
}
