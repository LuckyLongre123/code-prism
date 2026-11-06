import { Suspense } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { fetchProblemBySlugFromDb } from '@/lib/db/repository';
import { WorkspaceContent } from '@/app/workspace/[id]/WorkspaceContent';
import WorkspaceSkeleton from '@/app/workspace/[id]/loading';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function ProblemWorkspace({ slug }: { slug: string }) {
  noStore();
  const dbProblem = await fetchProblemBySlugFromDb(slug);
  return (
    <WorkspaceContent
      key={slug}
      slug={slug}
      problemId={slug}
      initialProblem={dbProblem}
    />
  );
}

export default async function ProblemsSlugPage({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense key={slug} fallback={<WorkspaceSkeleton key={slug} />}>
      <ProblemWorkspace key={slug} slug={slug} />
    </Suspense>
  );
}

