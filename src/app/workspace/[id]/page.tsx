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

export default async function WorkspacePage({ params }: PageProps) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--background)] text-xs text-[var(--muted)]">
          Loading problem workspace...
        </div>
      }
    >
      <WorkspaceContent problemId={id} />
    </Suspense>
  );
}
