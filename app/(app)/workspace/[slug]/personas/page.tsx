import { db } from '@/lib/db';
import { personas, workspaces } from '@/drizzle/schema';
import { getWorkspaceBySlug } from '@/server/queries/workspace';
import { eq } from 'drizzle-orm';

export default async function PersonasPage({ params }: { params: { slug: string } }) {
  const ws = await getWorkspaceBySlug(params.slug);
  if (!ws) return null;
  const rows = await db
    .select({ id: personas.id, name: personas.name, assumptions: personas.assumptions, evidence: personas.evidence })
    .from(personas)
    .where(eq(personas.workspaceId, ws.id));
  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Personas</h2>
        <form action="/api/personas/generate" method="post">
          <button formMethod="post" className="px-3 py-1.5 text-sm border rounded-md">Generate Persona</button>
        </form>
      </div>
      <div className="divide-y divide-gray-200">
        {rows.map((p) => (
          <div key={p.id} className="py-3">
            <div className="font-medium">{p.name}</div>
            <div className="text-xs text-gray-500 whitespace-pre-wrap">{p.assumptions}</div>
          </div>
        ))}
        {rows.length === 0 && <div className="text-sm text-gray-600">No personas yet.</div>}
      </div>
    </div>
  );
}


