// app/api/scraperecenttweets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { BadRequestError, errorResponse, readJsonBody } from '@/lib/apiGuards';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const rawUsername = typeof body.username === 'string' ? body.username.trim().replace(/^@/, '') : '';

    // X/Twitter handles are 1-15 letters, digits or underscores.
    if (!/^[A-Za-z0-9_]{1,15}$/.test(rawUsername)) {
      throw new BadRequestError('username must be an X/Twitter handle');
    }
    const username = rawUsername;

    const result = await exa.searchAndContents(
        `from:${username}`,
        {
          type: "keyword",
          livecrawl: "always",
          includeDomains: ["twitter.com"],
          category: "tweet",
          startPublishedDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
          endPublishedDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          includeText: [username],
        }
      )

    return NextResponse.json({ results: result.results });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}