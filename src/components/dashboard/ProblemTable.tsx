'use client';

import React, { useTransition, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Circle, ArrowRight, FolderKanban, Loader2 } from 'lucide-react';
import { ProblemDef, Difficulty } from '@/types';
import { useProblemStore } from '@/lib/store/problem-store';

interface ProblemTableProps {
  problems: ProblemDef[];
  onResetFilters?: () => void;
}

export function getDifficultyBadge(difficulty: Difficulty) {
  switch (difficulty) {
    case 'Easy':
      return (
        <span className="inline-flex items-center rounded-full bg-panel-border px-2.5 py-0.5 text-xs font-medium text-easy">
          Easy
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center rounded-full bg-panel-border px-2.5 py-0.5 text-xs font-medium text-medium">
          Medium
        </span>
      );
    case 'Hard':
      return (
        <span className="inline-flex items-center rounded-full bg-panel-border px-2.5 py-0.5 text-xs font-medium text-hard">
          Hard
        </span>
      );
  }
}

export function ProblemTable({ problems, onResetFilters }: ProblemTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [navigatingId, setNavigatingId] = useState<string | null>(null);

  const isSolved = useProblemStore((state) => state.isSolved);
  const toggleSolved = useProblemStore((state) => state.toggleSolved);

  const handleNavigate = (problemId: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setNavigatingId(problemId);
    startTransition(() => {
      router.push(`/workspace/${problemId}`);
    });
  };

  if (problems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg bg-panel border border-border px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-panel-border text-muted">
          <FolderKanban className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          No matching problems found
        </h3>
        <p className="mt-1.5 max-w-sm text-xs text-muted">
          Try selecting a different category or clearing your search filter.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-md bg-panel-border hover:bg-panel-hover px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg bg-panel border border-border">
      {/* Desktop & Tablet Table View with horizontal scroll (>= sm) */}
      <div className="hidden sm:block overflow-x-auto w-full">
        <table className="w-full min-w-[580px] text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border bg-panel text-muted">
              <th scope="col" className="w-12 py-3 pl-4 pr-2 text-center font-medium">
                Status
              </th>
              <th scope="col" className="py-3 px-4 font-medium">
                Title
              </th>
              <th scope="col" className="w-44 py-3 px-4 font-medium">
                Category
              </th>
              <th scope="col" className="w-28 py-3 px-4 font-medium">
                Difficulty
              </th>
              <th scope="col" className="w-32 py-3 px-4 text-right font-medium">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {problems.map((problem) => {
              const solved = isSolved(problem.id);
              const isTargetNavigating = isPending && navigatingId === problem.id;

              return (
                <tr
                  key={problem.id}
                  className="group bg-panel transition-colors hover:bg-panel-hover"
                >
                  {/* Status Toggle / Icon */}
                  <td className="py-3 pl-4 pr-2 text-center">
                    <button
                      type="button"
                      onClick={() => toggleSolved(problem.id)}
                      title={solved ? 'Mark as Unsolved' : 'Mark as Solved'}
                      aria-label={solved ? `${problem.title} is Solved` : `${problem.title} is Unsolved`}
                      className="inline-flex cursor-pointer items-center justify-center transition-transform hover:scale-110"
                    >
                      {solved ? (
                        <CheckCircle2 className="h-4 w-4 text-easy" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted opacity-40 group-hover:opacity-80" />
                      )}
                    </button>
                  </td>

                  {/* Title */}
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={(e) => handleNavigate(problem.id, e)}
                      className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-[#0A84FF] text-left cursor-pointer"
                    >
                      <span>{problem.title}</span>
                      {isTargetNavigating && (
                        <Loader2 className="h-3 w-3 animate-spin text-accent shrink-0" />
                      )}
                    </button>
                  </td>

                  {/* Category */}
                  <td className="py-3 px-4 text-muted">
                    <span className="inline-flex items-center rounded-full bg-panel-border px-2.5 py-0.5 text-[11px] text-muted">
                      {problem.category}
                    </span>
                  </td>

                  {/* Difficulty */}
                  <td className="py-3 px-4">{getDifficultyBadge(problem.difficulty)}</td>

                  {/* Solve CTA */}
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => handleNavigate(problem.id, e)}
                      disabled={isTargetNavigating}
                      className={`inline-flex items-center gap-1.5 rounded-md bg-panel-border px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-panel-hover active:scale-95 cursor-pointer ${
                        isTargetNavigating ? 'opacity-60 cursor-wait' : ''
                      }`}
                    >
                      {isTargetNavigating ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin text-accent" />
                          <span>Loading...</span>
                        </>
                      ) : (
                        <>
                          <span>Solve</span>
                          <ArrowRight className="h-3 w-3 text-muted" />
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View (< 640px) */}
      <div className="divide-y divide-border sm:hidden">
        {problems.map((problem) => {
          const solved = isSolved(problem.id);
          return (
            <div
              key={problem.id}
              className="flex flex-col gap-2.5 p-3.5 bg-panel transition-colors hover:bg-panel-hover"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleSolved(problem.id)}
                    aria-label={solved ? `${problem.title} is Solved` : `${problem.title} is Unsolved`}
                    className="cursor-pointer shrink-0"
                  >
                    {solved ? (
                      <CheckCircle2 className="h-4 w-4 text-easy" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted opacity-40" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleNavigate(problem.id, e)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-foreground hover:text-[#0A84FF] text-left truncate cursor-pointer"
                  >
                    <span className="truncate">{problem.title}</span>
                    {isPending && navigatingId === problem.id && (
                      <Loader2 className="h-3 w-3 animate-spin text-accent shrink-0" />
                    )}
                  </button>
                </div>
                <div className="shrink-0">
                  {getDifficultyBadge(problem.difficulty)}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-muted">
                <span className="inline-flex items-center rounded-full bg-panel-border px-2 py-0.5 text-[10px] sm:text-[11px] text-muted">
                  {problem.category}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => handleNavigate(problem.id, e)}
                disabled={isPending && navigatingId === problem.id}
                className={`mt-1 flex h-8 sm:h-9 w-full items-center justify-center gap-1.5 rounded-md bg-panel-border px-4 text-xs font-medium text-foreground transition-all hover:bg-panel-hover active:scale-95 cursor-pointer ${
                  isPending && navigatingId === problem.id ? 'opacity-60 cursor-wait' : ''
                }`}
              >
                {isPending && navigatingId === problem.id ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <span>Solve</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
