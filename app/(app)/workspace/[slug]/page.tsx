import { getWorkspaceBySlug } from '@/server/queries/workspace';

export default async function WorkspaceHome({ params }: { params: { slug: string } }) {
  const ws = await getWorkspaceBySlug(params.slug);
  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-semibold">Workspace: {ws?.name}</h1>
      <p className="text-gray-600 mt-2">Slug: {ws?.slug}</p>
    </div>
  );
}


