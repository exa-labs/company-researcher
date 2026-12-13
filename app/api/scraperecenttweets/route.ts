// app/api/scraperecenttweets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { BadRequestError, errorResponse, readJsonBody } from '@/lib/apiGuards';
import { normalizeXHandle } from '@/lib/xProfile';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const username = normalizeXHandle(body.username);
    if (!username) {
      throw new BadRequestError('username must be an X/Twitter handle');
    }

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
