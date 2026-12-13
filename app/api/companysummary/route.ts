// /app/api/companysummary/route.ts 
import { NextRequest, NextResponse } from 'next/server';
import { BadRequestError, errorResponse, readJsonBody, requireDomain } from '@/lib/apiGuards';
import { excerptPageContent, MAIN_PAGE_MAX_CHARS, SUBPAGES_MAX_CHARS } from '@/lib/companyPageContent';
import { anthropic } from "@ai-sdk/anthropic";
import { generateObject } from 'ai';
import { z } from 'zod';

export const maxDuration = 100;

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody(req, 512 * 1024);
    const { subpages, mainpage } = body;

    if (!subpages || !mainpage) {
      throw new BadRequestError('Mainpage or subpage content is required');
    }
    const websiteurl = requireDomain(body.websiteurl);

    const subpagesText = excerptPageContent(subpages, SUBPAGES_MAX_CHARS);
    const mainpageText = excerptPageContent(mainpage, MAIN_PAGE_MAX_CHARS);

    // Define the schema as an object with a 'sections' array
    const summarySchema = z.object({
      sections: z.array(z.object({
        heading: z.string(),
        text: z.string()
      }))
    });

    const { object } = await generateObject({
      model: anthropic('claude-3-7-sonnet-latest'),
      schema: summarySchema,
      output: 'object',
      maxTokens: 2000,
      system: "All the output content should be in simple english. Don't use any difficult words. Keep sentences short and simple.  Use unique emojis for each heading.",
      prompt: `You are an expert at writing important points about a company.
      Here are the content from a company's website so you can understand about the company in detail.
      
      SUBPAGES CONTENT (includes about, pricing, faq, blog, etc):
      ${subpagesText}
      
      MAIN WEBSITE CONTENT:
      ${mainpageText}
      
      Now, after understanding about this company whose url is ${websiteurl}, give me headings and the relevant content about it.

      Headings could be the companys's: Main Product, Target Users, Pricing, Goal, Strengths, and more key points, whichever are relevant. Don't have to include a specific heading if it doesn't have enough source about it, and you can also make up your own headings whichever seems apt.
      
      Don't make up any information yourself, only use the information which is given in the above content.

      It should be (an emoji with heading) and then text with it. Give maximum 6 headings (the most important ones).

      The text/description should be short, simple and easy to understand.

      All the output content should be in simple english.

      Use unique emojis for each heading.
      
      Output the result as JSON.`
    });
    
    // Return the sections array from the response
    return NextResponse.json({ result: object.sections });

  } catch (error) {
    return errorResponse(error, 'Company summary API failed');
  }
}
