// app/api/findnews/route.ts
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
      `${websiteurl} Latest News:`,
      {
        category: "news",
        type: "keyword",
        text: true,
        livecrawl: "always",
        includeText: [websiteurl],
        numResults: 10,
        excludeDomains: [websiteurl]
      }
    );

    return NextResponse.json({ results: result.results });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}