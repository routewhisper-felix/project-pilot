import { db } from '@/lib/db';
import { simulationRuns, evaluationFormResponses } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

export default async function RunDetails({ params }: { params: { id: string, slug: string } }) {
  const [run] = await db
    .select({ id: simulationRuns.id, type: simulationRuns.type, status: simulationRuns.status, results: simulationRuns.resultsJson })
    .from(simulationRuns)
    .where(eq(simulationRuns.id, params.id));

  const responses = await db
    .select({ data: evaluationFormResponses.responsesJson, scores: evaluationFormResponses.scoresJson })
    .from(evaluationFormResponses)
    .where(eq(evaluationFormResponses.simulationRunId, params.id));

  if (!run) return <div className="max-w-5xl mx-auto p-6 text-sm text-gray-600">Run not found.</div>;

  const r = run.results as any;
  const s = responses[0]?.scores as any;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-xl font-semibold mb-2">Pitch Validation</h2>
      <div className="text-sm text-gray-600 mb-4">Status: {run.status}</div>
      {s && (
        <div className="grid grid-cols-3 gap-3 mb-4 text-sm">
          <div className="p-3 border rounded-md">Clarity: {s.clarity}</div>
          <div className="p-3 border rounded-md">Relevance: {s.relevance}</div>
          <div className="p-3 border rounded-md">Interest: {s.interest}</div>
        </div>
      )}
      {r?.top_pros && (
        <div className="mb-3">
          <div className="font-medium mb-1">Top Pros</div>
          <ul className="list-disc ml-5 text-sm text-gray-800">
            {r.top_pros.map((p: string, i: number) => (<li key={i}>{p}</li>))}
          </ul>
        </div>
      )}
      {r?.top_cons && (
        <div className="mb-3">
          <div className="font-medium mb-1">Top Cons</div>
          <ul className="list-disc ml-5 text-sm text-gray-800">
            {r.top_cons.map((p: string, i: number) => (<li key={i}>{p}</li>))}
          </ul>
        </div>
      )}
      {r?.final_comment && (
        <div className="text-sm text-gray-800 whitespace-pre-wrap">{r.final_comment}</div>
      )}
    </div>
  );
}


