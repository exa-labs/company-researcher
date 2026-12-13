import { NextRequest, NextResponse } from 'next/server';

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

  const reader = req.body?.getReader();
  if (!reader) {
    throw new BadRequestError('Invalid JSON body');
  }

  const decoder = new TextDecoder();
  let bytesRead = 0;
  let raw = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      bytesRead += value.byteLength;
      if (bytesRead > maxBytes) {
        throw new BadRequestError('Request body too large');
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    // Cancelling the request stream can close the socket before Next.js responds.
    reader.releaseLock();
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

export function errorResponse(error: unknown, publicMessage: string): NextResponse {
  if (error instanceof BadRequestError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(publicMessage, error);
  return NextResponse.json({ error: publicMessage }, { status: 500 });
}
