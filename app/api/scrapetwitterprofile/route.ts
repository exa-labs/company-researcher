// app/api/scrapetwitterprofile/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, readJsonBody, requireDomain } from '@/lib/apiGuards';
import { getXProfileHandle, X_PROFILE_DOMAINS } from '@/lib/xProfile';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const websiteurl = requireDomain(body.websiteurl);

    const result = await exa.searchAndContents(
        `${websiteurl} Twitter (X) profile:`,
        {
          type: "keyword",
          text: true,
          numResults: 1,
          livecrawl: "always",
          includeText: [websiteurl],
          includeDomains: X_PROFILE_DOMAINS
        }
    )

    const profile = result.results[0];
    const username = profile ? getXProfileHandle(profile.url) : undefined;
    return NextResponse.json({ results: result.results, username });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}
