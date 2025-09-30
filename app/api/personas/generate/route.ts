import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { getDefaultModel } from '@/lib/ai/providers';
import { db } from '@/lib/db';
import { personas, businessProfiles, workspaces, workspaceMembers } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import { generateEmbedding } from '@/lib/ai/embeddings';
import { stackServerApp } from '@/stack';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

    const ws = await db
      .select({ id: workspaces.id })
      .from(workspaceMembers)
      .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(eq(workspaceMembers.userId, user.id))
      .limit(1);
    const workspaceId = ws[0]?.id;
    if (!workspaceId) return NextResponse.json({ error: 'no_workspace' }, { status: 400 });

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


