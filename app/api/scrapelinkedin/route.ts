// app/api/scrapelinkedin/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, readJsonBody, requireDomain } from '@/lib/apiGuards';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const websiteurl = requireDomain(body.websiteurl);

    // Use Exa to search for content related to the claim
    const result = await exa.searchAndContents(
      `${websiteurl} company Linkedin profile:`,
      {
        text: true,
        numResults: 1,
        includeDomains: ["linkedin.com"]
      }
    );

    return NextResponse.json({ results: result.results });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}