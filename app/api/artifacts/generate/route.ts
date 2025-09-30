import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { getDefaultModel } from '@/lib/ai/providers';
import { db } from '@/lib/db';
import { artifacts, businessProfiles, workspaces, workspaceMembers } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import { put } from '@vercel/blob';
import { stackServerApp } from '@/stack';
import { assertRateLimit } from '@/lib/rate-limit';
import { getDefaultWorkspaceForUser } from '@/server/auth/authorize';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const { type } = await req.json();
    if (!['summary', 'brand_tone'].includes(type)) {
      return NextResponse.json({ error: 'invalid_type' }, { status: 400 });
    }

    const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

    const ws = await getDefaultWorkspaceForUser(user.id);
    const workspaceId = ws?.id;
    if (!workspaceId) return NextResponse.json({ error: 'no_workspace' }, { status: 400 });

    const rl = await assertRateLimit(`gen:${user.id}`, 10, 60);
    if (!('allowed' in rl) || rl.allowed === false) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
    }

    const [bp] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.workspaceId, workspaceId));

    const model = getDefaultModel();

    const prompt = type === 'summary'
      ? `Create a concise Business Summary (<= 250 words) in markdown for the following:
Identifier: ${bp?.identifier ?? ''}
One-liner: ${bp?.oneLiner ?? ''}
Target market: ${bp?.targetMarket ?? ''}
Core need/desire: ${bp?.coreNeed ?? ''}
Value proposition: ${bp?.valueProposition ?? ''}
Short-term goals: ${bp?.shortTermGoals ?? ''}
Use headings and bullets sparingly. Be specific and decisive.`
      : `Create a concise Brand & Tone Guide (<= 200 words) in markdown for:
Identifier: ${bp?.identifier ?? ''}
One-liner: ${bp?.oneLiner ?? ''}
Audience: ${bp?.targetMarket ?? ''}
Include: brand adjectives (3-5), voice dos/don'ts, sample tagline.`;

    const { text } = await generateText({ model, prompt });

    // Persist to Blob (optional but useful)
    const blob = await put(`artifacts/${workspaceId}/${Date.now()}-${type}.md`, text, {
      access: 'public',
      contentType: 'text/markdown',
    });

    const inserted = await db
      .insert(artifacts)
      .values({ workspaceId, type, title: type === 'summary' ? 'Business Summary' : 'Brand & Tone Guide', contentMd: text, blobUrl: blob.url })
      .returning({ id: artifacts.id });

    return NextResponse.json({ id: inserted[0].id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'error' }, { status: 500 });
  }
}


