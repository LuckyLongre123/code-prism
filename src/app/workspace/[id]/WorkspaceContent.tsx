'use client';

import React, { useEffect, Suspense, lazy } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';
import { getProblemById, convertFallbackToProblemDef } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { useExecutionStore } from '@/lib/store/execution-store';
import { WorkspaceLayout } from '@/components/workspace/WorkspaceLayout';
import { safeLocalStorage } from '@/lib/storage/safe-storage';
import {
  DescriptionSkeleton,
  EditorSkeleton,
  BottomPanelSkeleton,
  WorkspaceSkeleton,
} from '@/components/workspace/WorkspaceSkeletons';
import { ProblemDescriptionPanel } from '@/components/workspace/ProblemDescriptionPanel';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { VisualizerMount } from '@/components/visualizer/VisualizerMount';

interface WorkspaceContentProps {
  problemId: string;
  initialProblem?: any;
}

export function WorkspaceContent({ problemId, initialProblem }: WorkspaceContentProps) {
  const problem = React.useMemo(() => {
    if (initialProblem) {
      return convertFallbackToProblemDef(initialProblem);
    }
    return getProblemById(problemId);
  }, [problemId, initialProblem]);
  const isSolved = useProblemStore((state) => state.isSolved);
  const resetExecution = useExecutionStore((state) => state.reset);
  const [isEditorReady, setIsEditorReady] = React.useState(false);

  // Safety fallback: Never keep skeleton visible indefinitely if Monaco takes longer than 1200ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsEditorReady(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [problem?.id]);

  const handleEditorReady = React.useCallback(() => {
    setIsEditorReady(true);
  }, []);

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
          <CodeEditor key={problem.id} problem={problem} onReady={handleEditorReady} />
        </Suspense>
      </div>
    ),
    [problem.id, handleEditorReady]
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
      className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-background text-foreground transition-colors duration-200 pt-12 sm:pt-0"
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

      {/* Synchronized Workspace Skeleton Overlay: single smooth transition across all 3 panels */}
      {!isEditorReady && (
        <div className="absolute inset-0 z-50 bg-background pointer-events-auto transition-opacity duration-150">
          <WorkspaceSkeleton />
        </div>
      )}
    </div>
  );
}
