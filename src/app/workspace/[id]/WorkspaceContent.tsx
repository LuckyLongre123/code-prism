'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Circle, AlertCircle, Tag, Building2 } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';
import { getProblemById } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { getDifficultyBadge } from '@/components/dashboard/ProblemTable';
import { VisualizerMount } from '@/components/visualizer/VisualizerMount';

interface WorkspaceContentProps {
  problemId: string;
}

export function WorkspaceContent({ problemId }: WorkspaceContentProps) {
  const problem = getProblemById(problemId);
  const isSolved = useProblemStore((state) => state.isSolved);
  const toggleSolved = useProblemStore((state) => state.toggleSolved);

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
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Problem List</span>
          </Link>

          {/* Mark as Solved action button */}
          <button
            type="button"
            onClick={() => toggleSolved(problem.id)}
            className={`inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors ${
              solved
                ? 'bg-panel text-easy'
                : 'bg-panel text-muted hover:text-foreground'
            }`}
          >
            {solved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-easy" />
                <span>Solved</span>
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" />
                <span>Mark as Solved</span>
              </>
            )}
          </button>
        </div>

        {/* Workspace Grid (Foundation for Phase 2 Split Pane) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Problem Details */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-lg bg-panel border border-border p-5">
              {/* Problem Title & Status */}
              <div className="mb-3 flex items-center justify-between">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  {problem.title}
                </h1>
                {solved && (
                  <span className="flex items-center gap-1 text-xs font-medium text-easy">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Solved</span>
                  </span>
                )}
              </div>

              {/* Badges bar */}
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {getDifficultyBadge(problem.difficulty)}
                <span className="inline-flex items-center gap-1 rounded-full bg-panel-border px-2.5 py-0.5 text-xs text-muted">
                  <Tag className="h-3 w-3" />
                  <span>{problem.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-panel-border px-2.5 py-0.5 text-xs text-muted">
                  <Building2 className="h-3 w-3" />
                  <span>{problem.dataStructureCategory}</span>
                </span>
              </div>

              {/* Description */}
              <div className="mb-6 space-y-3 text-xs leading-relaxed text-foreground">
                {problem.description.split('\n\n').map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Examples */}
              <div className="mb-6 space-y-4">
                {problem.examples.map((example, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="font-semibold text-xs text-foreground">
                      Example {idx + 1}:
                    </div>
                    <div className="rounded-md bg-background border border-border p-3 text-xs font-mono text-foreground">
                      <div>
                        <span className="text-muted">Input: </span>
                        {example.input}
                      </div>
                      <div>
                        <span className="text-muted">Output: </span>
                        {example.output}
                      </div>
                      {example.explanation && (
                        <div className="mt-1 text-muted">
                          <span className="text-muted">Explanation: </span>
                          {example.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Constraints */}
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  Constraints:
                </div>
                <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                  {problem.constraints.map((constraint, idx) => (
                    <li key={idx} className="font-mono text-[11px]">
                      {constraint}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right Column: Decoupled Dynamic Visualizer Mount */}
          <div className="space-y-4 lg:col-span-6">
            <VisualizerMount problem={problem} />
          </div>
        </div>
      </main>
    </div>
  );
}
