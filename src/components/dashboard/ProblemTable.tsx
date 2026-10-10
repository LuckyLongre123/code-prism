'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, ArrowRight, FolderKanban } from 'lucide-react';
import { ProblemDef, Difficulty } from '@/types';
import { useProblemStore } from '@/lib/store/problem-store';

interface ProblemTableProps {
  problems: ProblemDef[];
  onResetFilters?: () => void;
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

export function ProblemTable({ problems, onResetFilters }: ProblemTableProps) {
  const isSolved = useProblemStore((state) => state.isSolved);
  const toggleSolved = useProblemStore((state) => state.toggleSolved);

  if (problems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--card-border)] bg-[var(--card)] px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/40 text-[var(--muted)]">
          <FolderKanban className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[var(--foreground)]">
          No matching problems found
        </h3>
        <p className="mt-1.5 max-w-sm text-xs text-[var(--muted)]">
          Try selecting a different category or clearing your search filter.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-all hover:bg-blue-500"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm">
      {/* Desktop Table View (>= 768px) */}
      <div className="hidden md:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--card-border)] bg-slate-800/10 text-[var(--muted)]">
              <th scope="col" className="w-12 py-3 pl-4 pr-2 text-center font-medium">
                Status
              </th>
              <th scope="col" className="py-3 px-4 font-medium">
                Title
              </th>
              <th scope="col" className="w-48 py-3 px-4 font-medium">
                Category
              </th>
              <th scope="col" className="w-28 py-3 px-4 font-medium">
                Difficulty
              </th>
              <th scope="col" className="w-36 py-3 px-4 text-right font-medium">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--card-border)]">
            {problems.map((problem) => {
              const solved = isSolved(problem.id);
              return (
                <tr
                  key={problem.id}
                  className="group transition-colors hover:bg-slate-800/25 dark:hover:bg-slate-800/40"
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
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--muted)] opacity-60 group-hover:opacity-100" />
                      )}
                    </button>
                  </td>

                  {/* Title */}
                  <td className="py-3 px-4">
                    <Link
                      href={`/workspace/${problem.id}`}
                      className="font-medium text-[var(--foreground)] transition-colors hover:text-blue-500 hover:underline"
                    >
                      {problem.title}
                    </Link>
                  </td>

                  {/* Category */}
                  <td className="py-3 px-4 text-[var(--muted)]">
                    <span className="rounded bg-slate-800/30 px-2 py-0.5 text-[11px] font-medium text-[var(--muted)] ring-1 ring-inset ring-[var(--card-border)]">
                      {problem.category}
                    </span>
                  </td>

                  {/* Difficulty */}
                  <td className="py-3 px-4">{getDifficultyBadge(problem.difficulty)}</td>

                  {/* Solve CTA */}
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/workspace/${problem.id}`}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-500 active:scale-95"
                    >
                      <span>Solve Problem</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View (< 768px) */}
      <div className="divide-y divide-[var(--card-border)] md:hidden">
        {problems.map((problem) => {
          const solved = isSolved(problem.id);
          return (
            <div
              key={problem.id}
              className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-800/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSolved(problem.id)}
                    aria-label={solved ? `${problem.title} is Solved` : `${problem.title} is Unsolved`}
                    className="cursor-pointer"
                  >
                    {solved ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 text-[var(--muted)]" />
                    )}
                  </button>
                  <Link
                    href={`/workspace/${problem.id}`}
                    className="text-sm font-semibold text-[var(--foreground)] hover:text-blue-500 hover:underline"
                  >
                    {problem.title}
                  </Link>
                </div>
                {getDifficultyBadge(problem.difficulty)}
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="rounded bg-slate-800/30 px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ring-[var(--card-border)]">
                  {problem.category}
                </span>
              </div>

              <Link
                href={`/workspace/${problem.id}`}
                className="mt-1 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-500"
              >
                <span>Solve Problem</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
