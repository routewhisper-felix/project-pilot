import { streamText, tool } from 'ai';
import { z } from 'zod';
import { getDefaultModel } from '@/lib/ai/providers';
import { db } from '@/lib/db';
import { businessProfiles, artifacts, workspaceMembers, workspaces } from '@/drizzle/schema';
import { traceStart } from '@/lib/metrics/tracing';
import { stackServerApp } from '@/stack';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { assertRateLimit } from '@/lib/rate-limit';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  console.log('[chat.api] POST /api/chat: request received');
  
  try {
    const { messages } = await req.json();
    console.log('[chat.api] messages parsed:', { count: messages.length, lastMessage: messages[messages.length - 1] });
    
    const t = traceStart('chat');

    // get user (for workspace scoping via our default slug scheme)
    const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
    console.log('[chat.api] user resolved:', { hasUser: !!user, userId: user?.id });
    
    // Rate limit per user
    if (user) {
      const rl = await assertRateLimit(`chat:${user.id}`, 20, 60);
      if (!('allowed' in rl) || rl.allowed === false) {
        console.warn('[chat.api] rate limit exceeded for user:', user.id);
        return new Response('Rate limit exceeded. Try again shortly.', { status: 429 });
      }
    }

    const model = getDefaultModel();
    console.log('[chat.api] model initialized:', { modelId: model.modelId });

    const result = streamText({
      model,
      messages,
      system:
        'You are a critical, concise business copilot. Collect Must fields: identifier, one-liner, target market, core need/desire, value proposition, short-term goals. If unclear, ask pointed questions. When sufficient, call tools to save profile and generate a brief Business Summary artifact. Never over-generate.',
    tools: {
      save_business_profile: tool({
        description: 'Persist or update the Business Profile for the current user workspace',
        parameters: z.object({
          identifier: z.string().describe('Business identifier or name'),
          oneLiner: z.string().describe('One-line business description'),
          targetMarket: z.string().optional().describe('Target market description'),
          coreNeed: z.string().optional().describe('Core customer need or desire'),
          valueProposition: z.string().optional().describe('Value proposition'),
          shortTermGoals: z.string().optional().describe('Short-term business goals'),
        }),
        execute: async (args) => {
          if (!user) return { ok: false, error: 'unauthorized' };
          // resolve default workspace via membership
          const ws = await db
            .select({ id: workspaces.id, slug: workspaces.slug })
            .from(workspaceMembers)
            .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
            .where(eq(workspaceMembers.userId, user.id))
            .limit(1);
          const workspaceId = ws[0]?.id;
          const slug = ws[0]?.slug;
          if (!workspaceId) return { ok: false, error: 'no_workspace' };

          const existing = await db
            .select({ id: businessProfiles.id })
            .from(businessProfiles)
            .where(eq(businessProfiles.workspaceId, workspaceId));
          if (existing.length > 0) {
            await db
              .update(businessProfiles)
              .set({
                identifier: args.identifier,
                oneLiner: args.oneLiner,
                targetMarket: args.targetMarket,
                coreNeed: args.coreNeed,
                valueProposition: args.valueProposition,
                shortTermGoals: args.shortTermGoals,
              })
              .where(eq(businessProfiles.workspaceId, workspaceId));
          } else {
            await db.insert(businessProfiles).values({
              workspaceId,
              identifier: args.identifier,
              oneLiner: args.oneLiner,
              targetMarket: args.targetMarket,
              coreNeed: args.coreNeed,
              valueProposition: args.valueProposition,
              shortTermGoals: args.shortTermGoals,
            });
          }
          return { ok: true, slug };
        },
      }),
      create_business_summary_artifact: tool({
        description: 'Create a concise Business Summary artifact with title and markdown content',
        parameters: z.object({
          title: z.string().describe('Artifact title'),
          contentMd: z.string().describe('Markdown content of the business summary'),
        }),
        execute: async (args) => {
          if (!user) return { ok: false, error: 'unauthorized' };
          const ws = await db
            .select({ id: workspaces.id })
            .from(workspaceMembers)
            .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
            .where(eq(workspaceMembers.userId, user.id))
            .limit(1);
          const workspaceId = ws[0]?.id;
          if (!workspaceId) return { ok: false, error: 'no_workspace' };
          await db.insert(artifacts).values({
            workspaceId,
            type: 'summary',
            title: args.title,
            contentMd: args.contentMd,
          });
          return { ok: true };
        },
      }),
    },
    onFinish: (result) => {
      console.log('[chat.api] stream finished:', { 
        finishReason: result.finishReason,
        usage: result.usage,
        textLength: result.text?.length,
      });
      t.end();
    },
    onError: (error) => {
      console.error('[chat.api] stream error:', error);
    },
  });

  console.log('[chat.api] streaming text result created, returning response');
  const response = result.toDataStreamResponse();
  console.log('[chat.api] response headers:', { 
    contentType: response.headers.get('content-type'),
    hasBody: !!response.body 
  });
  return response;
  } catch (error) {
    console.error('[chat.api] error in POST handler:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

