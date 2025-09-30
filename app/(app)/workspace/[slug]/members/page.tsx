import { getWorkspaceBySlug, listWorkspaceMembers } from '@/server/queries/workspace';

export default async function MembersPage({ params }: { params: { slug: string } }) {
  const ws = await getWorkspaceBySlug(params.slug);
  const members = ws ? await listWorkspaceMembers(ws.id) : [];
  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-xl font-semibold mb-4">Members</h2>
      <div className="divide-y divide-gray-200">
        {members.map(m => (
          <div key={`${m.id}-${m.role}`} className="py-3 flex items-center justify-between">
            <div>
              <div className="font-medium">{m.name || m.email || m.id}</div>
              <div className="text-xs text-gray-500">{m.email}</div>
            </div>
            <div className="text-sm text-gray-600">{m.role}</div>
          </div>
        ))}
        {members.length === 0 && (
          <div className="text-sm text-gray-500">No members yet.</div>
        )}
      </div>
    </div>
  );
}


