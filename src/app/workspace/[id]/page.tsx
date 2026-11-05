import { Suspense } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { fetchProblemBySlugFromDb } from '@/lib/db/repository';
import { WorkspaceContent } from './WorkspaceContent';
import WorkspaceSkeleton from './loading';

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ProblemWorkspace({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  noStore();
  const { id } = await paramsPromise;
  const dbProblem = await fetchProblemBySlugFromDb(id);
  return <WorkspaceContent key={id} problemId={id} initialProblem={dbProblem} />;
}

export default function WorkspacePage({ params }: PageProps) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ProblemWorkspace paramsPromise={params} />
    </Suspense>
  );
}
