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

function WorkspaceSkeleton() {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground animate-pulse">
      {/* Navbar Skeleton */}
      <div className="flex h-12 items-center justify-between border-b border-border bg-panel px-4">
        <div className="flex items-center gap-3">
          <div className="h-5 w-24 rounded bg-border" />
          <div className="h-4 w-32 rounded bg-border/60" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-7 w-20 rounded bg-border" />
          <div className="h-7 w-7 rounded bg-border" />
        </div>
      </div>

      {/* Main 3-Panel Split Area Skeleton */}
      <div className="flex flex-1 overflow-hidden p-2 gap-2">
        {/* Left Panel Skeleton */}
        <div className="w-[45%] h-full rounded-lg border border-border bg-panel p-4 space-y-4">
          <div className="flex gap-4 border-b border-border pb-2">
            <div className="h-4 w-20 rounded bg-border" />
            <div className="h-4 w-16 rounded bg-border/60" />
            <div className="h-4 w-24 rounded bg-border/60" />
          </div>
          <div className="h-6 w-48 rounded bg-border" />
          <div className="h-4 w-16 rounded bg-easy/30" />
          <div className="space-y-2 pt-2">
            <div className="h-3 w-full rounded bg-border/60" />
            <div className="h-3 w-5/6 rounded bg-border/60" />
            <div className="h-3 w-4/6 rounded bg-border/60" />
          </div>
        </div>

        {/* Right Columns Skeleton */}
        <div className="flex-1 flex flex-col gap-2 h-full">
          {/* Top-Right Editor Skeleton */}
          <div className="h-[55%] rounded-lg border border-border bg-panel p-3 space-y-3">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <div className="h-5 w-28 rounded bg-border" />
              <div className="h-5 w-16 rounded bg-border" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/3 rounded bg-border/50" />
              <div className="h-3 w-1/2 rounded bg-border/50" />
              <div className="h-3 w-2/3 rounded bg-border/50" />
            </div>
          </div>

          {/* Bottom-Right Visualizer Skeleton */}
          <div className="h-[45%] rounded-lg border border-border bg-panel p-3 space-y-3">
            <div className="flex justify-between items-center border-b border-border pb-2">
              <div className="h-5 w-32 rounded bg-border" />
              <div className="h-5 w-24 rounded bg-border" />
            </div>
            <div className="flex items-center justify-center h-24">
              <div className="h-4 w-40 rounded bg-border/40" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkspacePage({ params }: PageProps) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ProblemWorkspace paramsPromise={params} />
    </Suspense>
  );
}
