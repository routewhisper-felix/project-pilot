import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { getDefaultModel } from '@/lib/ai/providers';
import { db } from '@/lib/db';
import { personas, businessProfiles, workspaces, workspaceMembers } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import { generateEmbedding } from '@/lib/ai/embeddings';
import { stackServerApp } from '@/stack';
import { assertRateLimit } from '@/lib/rate-limit';
import { getDefaultWorkspaceForUser } from '@/server/auth/authorize';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

    const ws = await getDefaultWorkspaceForUser(user.id);
    const workspaceId = ws?.id;
    if (!workspaceId) return NextResponse.json({ error: 'no_workspace' }, { status: 400 });

    const rl = await assertRateLimit(`persona:${user.id}`, 6, 60);
    if (!('allowed' in rl) || rl.allowed === false) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }

    const [bp] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.workspaceId, workspaceId));

    const model = getDefaultModel();
    const prompt = `Create one realistic primary customer persona for the following business. Return plain JSON with keys: name, assumptions, evidence.
Business: ${bp?.identifier ?? ''} — ${bp?.oneLiner ?? ''}
Audience: ${bp?.targetMarket ?? ''}
Need: ${bp?.coreNeed ?? ''}`;
    const { text } = await generateText({ model, prompt });

    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    const json = jsonStart >= 0 && jsonEnd >= 0 ? text.slice(jsonStart, jsonEnd + 1) : '{}';
    const parsed = JSON.parse(json);

    const embedding = await generateEmbedding(
      `${parsed.name || ''}\n${parsed.assumptions || ''}\n${parsed.evidence || ''}`
    );

    const inserted = await db
      .insert(personas)
      .values({
        workspaceId,
        name: parsed.name || 'Primary Persona',
        assumptions: parsed.assumptions || '',
        evidence: parsed.evidence || '',
        embedding: embedding as unknown as any,
        realismScore: 0.8 as unknown as any,
      })
      .returning({ id: personas.id });

    return NextResponse.json({ id: inserted[0].id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'error' }, { status: 500 });
  }
}


