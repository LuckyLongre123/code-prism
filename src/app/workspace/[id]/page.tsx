import React, { Suspense } from 'react';
import { getAllProblems } from '@/problems/registry';
import { WorkspaceContent } from './WorkspaceContent';

export function generateStaticParams() {
  return getAllProblems().map((problem) => ({
    id: problem.id,
  }));
}

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ProblemWorkspace({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  return <WorkspaceContent key={id} problemId={id} />;
}

import WorkspaceSkeleton from './loading';

export default function WorkspacePage({ params }: PageProps) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ProblemWorkspace paramsPromise={params} />
    </Suspense>
  );
}
