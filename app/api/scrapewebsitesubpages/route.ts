// app/api/scrapewebsitesubpages/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, readJsonBody, requireDomain } from '@/lib/apiGuards';
import Exa from "exa-js";

export const maxDuration = 60;

const exa = new Exa(process.env.EXA_API_KEY as string);

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req);
    const websiteurl = requireDomain(body.websiteurl);

      const result = await exa.searchAndContents(
        websiteurl,
        {
          category: "company",
          type: "neural",
          text: true,
          numResults: 1,
          livecrawl: "always",
          subpages: 4,
          subpageTarget: ["about", "pricing", "faq", "blog"],
          includeDomains: [websiteurl]
        }
      )

    return NextResponse.json({ results: result.results });
  } catch (error) {
    return errorResponse(error, 'Failed to perform search');
  }
}