import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { businessProfiles, personas, simulationRuns, evaluationFormTemplates, evaluationFormResponses, workspaces, workspaceMembers } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import { runPitchValidation, ensurePitchTemplate } from '@/server/simulations/pitch';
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

    const [bp] = await db.select().from(businessProfiles).where(eq(businessProfiles.workspaceId, workspaceId));
    const [persona] = await db.select().from(personas).where(eq(personas.workspaceId, workspaceId)).limit(1);
    if (!bp || !persona) return NextResponse.json({ error: 'need_profile_and_persona' }, { status: 400 });

    const created = await db
      .insert(simulationRuns)
      .values({ workspaceId, type: 'pitch', status: 'running' })
      .returning({ id: simulationRuns.id });
    const runId = created[0].id;

    const results = await runPitchValidation({
      business: bp,
      persona: { name: persona.name, assumptions: persona.assumptions, evidence: persona.evidence },
    });

    await db
      .update(simulationRuns)
      .set({ status: 'succeeded', resultsJson: results })
      .where(eq(simulationRuns.id, runId));

    // Ensure template exists (global default)
    const tpl = ensurePitchTemplate();
    const existingTpl = await db
      .select({ id: evaluationFormTemplates.id })
      .from(evaluationFormTemplates)
      .where(eq(evaluationFormTemplates.key, tpl.key));
    if (existingTpl.length === 0) {
      await db.insert(evaluationFormTemplates).values({ key: tpl.key, schemaJson: tpl.schema as any });
    }

    // Store a normalized response
    await db.insert(evaluationFormResponses).values({
      workspaceId,
      simulationRunId: runId,
      personaId: persona.id,
      templateKey: tpl.key,
      responsesJson: results as any,
      scoresJson: {
        clarity: results.score_clarity,
        relevance: results.score_relevance,
        interest: results.score_interest,
      } as any,
    });

    return NextResponse.json({ id: runId, results });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'error' }, { status: 500 });
  }
}


