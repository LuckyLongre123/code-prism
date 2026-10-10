'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Circle, Code2, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';
import { getProblemById } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { Difficulty } from '@/types';

interface WorkspaceContentProps {
  problemId: string;
}

function getDifficultyBadge(difficulty: Difficulty) {
  switch (difficulty) {
    case 'Easy':
      return (
        <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-500 ring-1 ring-inset ring-emerald-500/20">
          Easy
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-500 ring-1 ring-inset ring-amber-500/20">
          Medium
        </span>
      );
    case 'Hard':
      return (
        <span className="inline-flex items-center rounded-md bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-500 ring-1 ring-inset ring-rose-500/20">
          Hard
        </span>
      );
  }
}

export function WorkspaceContent({ problemId }: WorkspaceContentProps) {
  const problem = getProblemById(problemId);
  const isSolved = useProblemStore((state) => state.isSolved);
  const toggleSolved = useProblemStore((state) => state.toggleSolved);

  if (!problem) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <Navbar />
        <main className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold">Problem Not Found</h1>
          <p className="mt-2 text-xs text-[var(--muted)]">
            The problem &quot;{problemId}&quot; does not exist or has not been registered yet.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-500"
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
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Problem Library</span>
          </Link>

          {/* Mark as Solved action button */}
          <button
            type="button"
            onClick={() => toggleSolved(problem.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
              solved
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-[var(--card-border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            {solved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Marked as Solved</span>
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" />
                <span>Mark as Solved</span>
              </>
            )}
          </button>
        </div>

        {/* Problem Header */}
        <div className="mb-8 flex flex-wrap items-center gap-3 border-b border-[var(--card-border)] pb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {problem.title}
          </h1>
          <div className="flex items-center gap-2">
            {getDifficultyBadge(problem.difficulty)}
            <span className="rounded bg-slate-800/30 px-2 py-0.5 text-xs font-medium text-[var(--muted)] ring-1 ring-inset ring-[var(--card-border)]">
              {problem.category}
            </span>
          </div>
        </div>

        {/* Workspace Grid (Foundation for Phase 2 Split Pane) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Problem Details */}
          <div className="space-y-6 lg:col-span-6">
            {/* Description */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">
                Description
              </h2>
              <div className="space-y-3 text-xs leading-relaxed text-[var(--foreground)]">
                {problem.description.split('\n\n').map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            {/* Examples */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">
                Examples
              </h2>
              <div className="space-y-4">
                {problem.examples.map((example, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--card-border)] bg-slate-900/40 p-3.5 text-xs"
                  >
                    <div className="font-semibold text-[var(--foreground)]">
                      Example {idx + 1}:
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-300">
                      <div>
                        <span className="text-[var(--muted)]">Input: </span>
                        {example.input}
                      </div>
                      <div>
                        <span className="text-[var(--muted)]">Output: </span>
                        {example.output}
                      </div>
                    </div>
                    {example.explanation && (
                      <p className="mt-1.5 text-[11px] text-[var(--muted)]">
                        <span className="font-semibold">Explanation: </span>
                        {example.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Constraints */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">
                Constraints
              </h2>
              <ul className="list-inside list-disc space-y-1.5 text-xs text-[var(--muted)]">
                {problem.constraints.map((constraint, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    {constraint}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Code Template & Workspace Mounting Preview */}
          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)]">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[var(--card-border)] bg-slate-900/60 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
                  <Code2 className="h-4 w-4 text-blue-400" />
                  <span>Code Template Preview</span>
                </div>
                <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-400">
                  TypeScript
                </span>
              </div>

              {/* Code display */}
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                <code>{problem.starterCode}</code>
              </pre>

              {/* Phase 2 mounting banner */}
              <div className="border-t border-[var(--card-border)] bg-slate-900/30 p-4 text-center">
                <p className="text-xs font-medium text-blue-400">
                  ⚡ Phase 2 Foundation Ready
                </p>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  The Monaco Editor and React Flow Canvas visualizer will mount here in Phase 2.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
