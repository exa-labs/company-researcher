// /app/api/companymap/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { BadRequestError, capForPrompt, errorResponse, readJsonBody, requireDomain } from '@/lib/apiGuards';
import { anthropic } from "@ai-sdk/anthropic";
import { generateObject } from 'ai';
import { z } from 'zod';

export const maxDuration = 100;

export async function POST(req: NextRequest) {
  try {
    // Page content is supplied by the browser, so bound both the request body
    // and how much of it reaches the model.
    const body = await readJsonBody(req, 256 * 1024);
    const { mainpage } = body;

    if (!mainpage) {
      throw new BadRequestError('Mainpage content is required');
    }
    const websiteurl = requireDomain(body.websiteurl);

    const mainpageText = capForPrompt(mainpage, 20_000);

    // Define a recursive schema for mind map nodes
    const mindMapNodeSchema = z.object({
      title: z.string(),
      children: z.array(z.object({
        title: z.string(),
        description: z.string(),
        children: z.array(z.object({
          title: z.string(),
          description: z.string()
        }))
      }))
    });

    const mindMapSchema = z.object({
      companyName: z.string(),
      rootNode: mindMapNodeSchema
    });

    const { object } = await generateObject({
      model: anthropic('claude-3-7-sonnet-latest'),
      schema: mindMapSchema,
      output: 'object',
      maxTokens: 3000,
      system: "Create clear, concise mind maps that help users quickly understand companies. Use simple English and focus on the most important aspects.",
      prompt: `You are an expert at creating insightful mind maps about companies.
      
      MAIN WEBSITE CONTENT:
      ${mainpageText}

      Create a mind map for the company at ${websiteurl}. The mind map should:
      1. Have exactly 3 levels of depth
      2. Start with the company's main focus/product as the central node
      3. Branch into 3-4 main categories (Level 1) such as:
         - Core Products/Services
         - Technology/Innovation
         - Market Position/Partnerships
         - Company Mission/Values
      4. Each Level 1 category should have 2-3 subcategories (Level 2)
      5. Each Level 2 subcategory should have a clear description
      
      Keep all text concise and easy to understand. Focus on the most important aspects that would help someone quickly grasp what the company does and why it matters.
      
      Format the response as a valid JSON object matching the specified schema.`
    });

    return NextResponse.json({ result: object });

  } catch (error) {
    return errorResponse(error, 'Company mind map API failed');
  }
}