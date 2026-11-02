'use client';

import React, { useEffect, Suspense, lazy } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';
import { getProblemById } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { useExecutionStore } from '@/lib/store/execution-store';
import { WorkspaceLayout } from '@/components/workspace/WorkspaceLayout';
import { safeLocalStorage } from '@/lib/storage/safe-storage';
import {
  DescriptionSkeleton,
  EditorSkeleton,
  BottomPanelSkeleton,
} from '@/components/workspace/WorkspaceSkeletons';

const ProblemDescriptionPanel = lazy(() =>
  import('@/components/workspace/ProblemDescriptionPanel').then((m) => ({
    default: m.ProblemDescriptionPanel,
  }))
);

const CodeEditor = lazy(() =>
  import('@/components/editor/CodeEditor').then((m) => ({
    default: m.CodeEditor,
  }))
);

const VisualizerMount = lazy(() =>
  import('@/components/visualizer/VisualizerMount').then((m) => ({
    default: m.VisualizerMount,
  }))
);

interface WorkspaceContentProps {
  problemId: string;
}

export function WorkspaceContent({ problemId }: WorkspaceContentProps) {
  const problem = getProblemById(problemId);
  const isSolved = useProblemStore((state) => state.isSolved);
  const resetExecution = useExecutionStore((state) => state.reset);

  // State Reset on Navigation: Clear old execution states, frames, and results when problem changes
  useEffect(() => {
    resetExecution();
  }, [problem?.id, resetExecution]);

  // Success Reset Mechanism: Clear crash counter when workspace mounts cleanly without error
  useEffect(() => {
    safeLocalStorage.setItem('workspace_crash_count', '0');
  }, [problemId]);

  if (!problem) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-hard/10 text-hard ring-1 ring-hard/20">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-foreground">Problem Not Found</h1>
          <p className="mt-2 text-xs text-muted">
            The problem &quot;{problemId}&quot; does not exist or has not been registered yet.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-panel-border hover:bg-panel-hover px-4 py-2 text-xs font-semibold text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Problem Library</span>
          </Link>
        </main>
      </div>
    );
  }

  const solved = isSolved(problem.id);

  const leftPanel = React.useMemo(
    () => (
      <div className="order-1 flex flex-col h-full w-full">
        <Suspense fallback={<DescriptionSkeleton />}>
          <ProblemDescriptionPanel key={problem.id} problem={problem} isSolved={solved} />
        </Suspense>
      </div>
    ),
    [problem.id, solved]
  );

  const topRightPanel = React.useMemo(
    () => (
      <div className="order-2 flex flex-col h-full w-full">
        <Suspense fallback={<EditorSkeleton />}>
          <CodeEditor key={problem.id} problem={problem} />
        </Suspense>
      </div>
    ),
    [problem.id]
  );

  const bottomRightPanel = React.useMemo(
    () => (
      <div className="order-3 flex flex-col h-full w-full">
        <Suspense fallback={<BottomPanelSkeleton />}>
          <VisualizerMount key={problem.id} problem={problem} />
        </Suspense>
      </div>
    ),
    [problem.id]
  );

  return (
    <div
      data-difficulty={problem.difficulty.toLowerCase()}
      className="h-[100dvh] w-full max-w-full overflow-hidden bg-background text-foreground transition-colors duration-200 pt-12 sm:pt-0"
    >
      <Navbar />

      {/* 
        Workspace Panels Layout:
        - Mobile (< lg): Stacked vertically as Top: Description (order-1), Middle: Editor (order-2), Bottom: Visualizer (order-3)
        - Desktop (>= lg): 3-panel split layout via react-resizable-panels
      */}
      <WorkspaceLayout
        leftPanel={leftPanel}
        topRightPanel={topRightPanel}
        bottomRightPanel={bottomRightPanel}
        difficulty={problem.difficulty}
      />
    </div>
  );
}
