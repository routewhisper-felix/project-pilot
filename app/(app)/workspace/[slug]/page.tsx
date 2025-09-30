import { getWorkspaceBySlug } from '@/server/queries/workspace';
import { db } from '@/lib/db';
import { artifacts, personas, simulationRuns, businessProfiles } from '@/drizzle/schema';
import { eq, desc } from 'drizzle-orm';
import Link from 'next/link';

export default async function WorkspaceHome({ params }: { params: { slug: string } }) {
  const ws = await getWorkspaceBySlug(params.slug);
  if (!ws) return null;
  const [artCountRow] = await db.select({ count: db.fn.count(artifacts.id) }).from(artifacts).where(eq(artifacts.workspaceId, ws.id));
  const [personaCountRow] = await db.select({ count: db.fn.count(personas.id) }).from(personas).where(eq(personas.workspaceId, ws.id));
  const [latestRun] = await db
    .select({ id: simulationRuns.id, status: simulationRuns.status })
    .from(simulationRuns)
    .where(eq(simulationRuns.workspaceId, ws.id))
    .orderBy(desc(simulationRuns.createdAt))
    .limit(1);
  const [bpCountRow] = await db
    .select({ count: db.fn.count(businessProfiles.id) })
    .from(businessProfiles)
    .where(eq(businessProfiles.workspaceId, ws.id));

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">{ws.name}</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href={`/artifacts`} className="p-4 border rounded-md hover:shadow-sm">
          <div className="text-sm text-gray-500">Artifacts</div>
          <div className="text-2xl font-semibold">{Number(artCountRow.count) || 0}</div>
        </Link>
        <Link href={`/workspace/${params.slug}/personas`} className="p-4 border rounded-md hover:shadow-sm">
          <div className="text-sm text-gray-500">Personas</div>
          <div className="text-2xl font-semibold">{Number(personaCountRow.count) || 0}</div>
        </Link>
        <Link href={`/workspace/${params.slug}/simulations`} className="p-4 border rounded-md hover:shadow-sm">
          <div className="text-sm text-gray-500">Latest Simulation</div>
          <div className="text-sm mt-1">{latestRun ? `Status: ${latestRun.status}` : 'None yet'}</div>
        </Link>
      </div>
      {Number(bpCountRow.count) === 0 && (
        <div className="mt-6 p-4 border rounded-md bg-gray-50 text-sm">
          <div className="font-medium mb-1">Get started</div>
          <p className="text-gray-700 mb-2">Complete your Must fields to unlock artifacts and simulations.</p>
          <Link href="/chat" className="px-3 py-1.5 border rounded-md inline-block">Open Chat</Link>
        </div>
      )}
    </div>
  );
}


