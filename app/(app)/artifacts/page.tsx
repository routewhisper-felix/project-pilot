import { db } from '@/lib/db';
import { artifacts, workspaces, workspaceMembers } from '@/drizzle/schema';
import { getCurrentUser } from '@/server/auth/session';
import { eq, desc } from 'drizzle-orm';
import Link from 'next/link';

export default async function ArtifactsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const ws = await db
    .select({ id: workspaces.id, slug: workspaces.slug })
    .from(workspaceMembers)
    .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.userId, user.id))
    .limit(1);

  const workspaceId = ws[0]?.id;
  if (!workspaceId) {
    return (
      <div className="max-w-5xl mx-auto p-6 text-sm text-gray-600">No workspace found.</div>
    );
  }

  const rows = await db
    .select({ id: artifacts.id, type: artifacts.type, title: artifacts.title, createdAt: artifacts.createdAt })
    .from(artifacts)
    .where(eq(artifacts.workspaceId, workspaceId))
    .orderBy(desc(artifacts.createdAt));

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Artifacts</h1>
      <div className="flex gap-2 mb-4">
        <form action="/api/artifacts/generate" method="post">
          <input type="hidden" name="type" value="summary" />
          <button formMethod="post" className="px-3 py-1.5 text-sm border rounded-md">Generate Summary</button>
        </form>
        <form action="/api/artifacts/generate" method="post">
          <input type="hidden" name="type" value="brand_tone" />
          <button formMethod="post" className="px-3 py-1.5 text-sm border rounded-md">Generate Brand & Tone</button>
        </form>
      </div>
      {rows.length === 0 ? (
        <div className="text-sm text-gray-600">No artifacts yet.</div>
      ) : (
        <div className="divide-y divide-gray-200">
          {rows.map((a) => (
            <div key={a.id} className="py-3 flex items-center justify-between">
              <div>
                <Link href={`/artifacts/${a.id}`} className="font-medium hover:underline">
                  {a.title || a.type}
                </Link>
                <div className="text-xs text-gray-500">{a.type}</div>
              </div>
              <div className="text-xs text-gray-500">{a.createdAt?.toISOString?.().slice(0, 19).replace('T', ' ')}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


