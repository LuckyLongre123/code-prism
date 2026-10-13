'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';
import { getProblemById } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { WorkspaceLayout } from '@/components/workspace/WorkspaceLayout';
import { ProblemDescriptionPanel } from '@/components/workspace/ProblemDescriptionPanel';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { VisualizerMount } from '@/components/visualizer/VisualizerMount';

interface WorkspaceContentProps {
  problemId: string;
}

export function WorkspaceContent({ problemId }: WorkspaceContentProps) {
  const problem = getProblemById(problemId);
  const isSolved = useProblemStore((state) => state.isSolved);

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

  return (
    <div className="h-screen w-screen overflow-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <WorkspaceLayout
        leftPanel={
          <ProblemDescriptionPanel problem={problem} isSolved={solved} />
        }
        topRightPanel={<CodeEditor key={problem.id} problem={problem} />}
        bottomRightPanel={
          <div className="flex h-full flex-col bg-panel">
            {/* Header Tabs for Visualizer */}
            <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-3">
              <div className="flex items-center gap-4">
                <span className="border-b-2 border-easy px-1 py-2 text-xs font-semibold text-foreground">
                  Visualizer
                </span>
                <span className="px-1 py-2 text-xs text-muted">Testcases</span>
                <span className="px-1 py-2 text-xs text-muted/50">Test Result</span>
              </div>
            </div>

            {/* Visualizer Canvas Slot */}
            <div className="flex-1 overflow-auto p-4">
              <VisualizerMount problem={problem} />
            </div>
          </div>
        }
      />
    </div>
  );
}
