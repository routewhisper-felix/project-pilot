import { db } from '@/lib/db';
import { artifacts } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import ReactMarkdown from 'react-markdown';

export default async function ArtifactView({ params }: { params: { id: string } }) {
  const [row] = await db
    .select({ id: artifacts.id, type: artifacts.type, title: artifacts.title, contentMd: artifacts.contentMd, blobUrl: artifacts.blobUrl })
    .from(artifacts)
    .where(eq(artifacts.id, params.id));
  if (!row) return <div className="max-w-3xl mx-auto p-6 text-sm text-gray-600">Artifact not found.</div>;
  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">{row.title || row.type}</h1>
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown>{row.contentMd || ''}</ReactMarkdown>
      </div>
      {row.blobUrl && (
        <a href={row.blobUrl} target="_blank" rel="noreferrer" className="inline-block mt-4 text-sm text-blue-600">Open raw file</a>
      )}
    </div>
  );
}


