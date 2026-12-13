// app/api/findcompetitors/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, readJsonBody, requireDomain, requireText } from '@/lib/apiGuards';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const websiteurl = requireDomain(body.websiteurl);
    // summaryText is the short Exa summary of the company's homepage; cap it so
    // this route cannot be used as an open-ended search proxy.
    const summaryText = requireText(body.summaryText, 'summaryText', 1000);

    // Use Exa to search for content related to the claim
    const result = await exa.searchAndContents(
      summaryText,
      {
        type: "auto",
        summary: {
            query: `Explain in one/two lines what does this company do in simple english. Don't use any diffcult words.`
          },
        livecrawl: "fallback",
        excludeText: [websiteurl],
        excludeDomains: [websiteurl, `*.${websiteurl}`]
      }
    );

    return NextResponse.json({ results: result.results });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}