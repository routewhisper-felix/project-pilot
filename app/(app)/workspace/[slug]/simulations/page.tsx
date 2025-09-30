import { db } from '@/lib/db';
import { simulationRuns, workspaces } from '@/drizzle/schema';
import { getWorkspaceBySlug } from '@/server/queries/workspace';
import { eq, desc } from 'drizzle-orm';
import Link from 'next/link';

export default async function SimulationsPage({ params }: { params: { slug: string } }) {
  const ws = await getWorkspaceBySlug(params.slug);
  if (!ws) return null;
  const rows = await db
    .select({ id: simulationRuns.id, type: simulationRuns.type, status: simulationRuns.status, createdAt: simulationRuns.createdAt })
    .from(simulationRuns)
    .where(eq(simulationRuns.workspaceId, ws.id))
    .orderBy(desc(simulationRuns.createdAt));
  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Simulations</h2>
        <form action="/api/simulations/pitch" method="post">
          <button formMethod="post" className="px-3 py-1.5 text-sm border rounded-md">Run Pitch Validation</button>
        </form>
      </div>
      <div className="divide-y divide-gray-200">
        {rows.map((r) => (
          <div key={r.id} className="py-3 flex items-center justify-between">
            <Link href={`/workspace/${params.slug}/simulations/${r.id}`} className="font-medium hover:underline">{r.type}</Link>
            <div className="text-xs text-gray-500">{r.status}</div>
          </div>
        ))}
        {rows.length === 0 && <div className="text-sm text-gray-600">No simulations yet.</div>}
      </div>
    </div>
  );
}


