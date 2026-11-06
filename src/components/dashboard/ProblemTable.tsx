'use client';

import React, { useTransition, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  FolderKanban,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
  ExternalLink,
  Play,
  Clock,
  Eye,
} from 'lucide-react';
import { ProblemDef, Difficulty } from '@/types';
import { useProblemStore } from '@/lib/store/problem-store';
import { isProblemReadyToRun, isProblemReadyToVisualize } from '@/problems/registry';

interface ProblemTableProps {
  problems: ProblemDef[];
  onResetFilters?: () => void;
}

export function getDifficultyBadge(difficulty: Difficulty) {
  switch (difficulty) {
    case 'Easy':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00B8A3]/10 border border-[#00B8A3]/25 px-2.5 py-0.5 text-xs font-semibold text-[#00B8A3] shadow-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00B8A3]" />
          Easy
        </span>
      );
    case 'Medium':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFA116]/10 border border-[#FFA116]/25 px-2.5 py-0.5 text-xs font-semibold text-[#FFA116] shadow-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFA116]" />
          Medium
        </span>
      );
    case 'Hard':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8615C]/10 border border-[#F8615C]/25 px-2.5 py-0.5 text-xs font-semibold text-[#F8615C] shadow-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F8615C]" />
          Hard
        </span>
      );
  }
}

export function ProblemTable({ problems, onResetFilters }: ProblemTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [navigatingId, setNavigatingId] = useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const isSolved = useProblemStore((state) => state.isSolved);
  const toggleSolved = useProblemStore((state) => state.toggleSolved);

  // Ensure current page is valid when problems change
  const totalPages = Math.max(1, Math.ceil(problems.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  // Reset pagination to page 1 whenever filtered problems list changes to prevent layout shifts
  React.useEffect(() => {
    setCurrentPage(1);
  }, [problems.length]);

  const paginatedProblems = useMemo(() => {
    if (pageSize === -1) return problems; // 'All' option
    const start = (safeCurrentPage - 1) * pageSize;
    return problems.slice(start, start + pageSize);
  }, [problems, safeCurrentPage, pageSize]);

  const handleNavigate = (problemId: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setNavigatingId(problemId);
    startTransition(() => {
      router.push(`/workspace/${problemId}`);
    });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      // Smooth scroll back to top of table
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  if (problems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl bg-panel/75 border border-border px-6 py-16 text-center shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-panel-border/80 text-muted shadow-xs">
          <FolderKanban className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          No matching problems found
        </h3>
        <p className="mt-1.5 max-w-sm text-xs text-muted">
          Try selecting another category, adjusting your difficulty filters, or clearing your search term.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-panel-border hover:bg-panel-hover px-4 py-2 text-xs font-semibold text-foreground transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <span>Reset All Filters</span>
          </button>
        )}
      </div>
    );
  }

  const startIdx = pageSize === -1 ? 1 : (safeCurrentPage - 1) * pageSize + 1;
  const endIdx = pageSize === -1 ? problems.length : Math.min(safeCurrentPage * pageSize, problems.length);

  return (
    <div className="flex flex-col gap-3">
      {/* Table Container */}
      <div className="overflow-hidden rounded-xl bg-panel/75 border border-border shadow-xs backdrop-blur-xs">
        {/* Desktop & Tablet Table View (>= sm) */}
        <div className="hidden sm:block overflow-x-auto w-full">
          <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-panel text-muted select-none">
                <th scope="col" className="w-12 py-3.5 pl-4 pr-1 text-center font-medium">
                  Status
                </th>
                <th scope="col" className="w-16 py-3.5 px-3 font-medium text-center">
                  #
                </th>
                <th scope="col" className="py-3.5 px-4 font-medium">
                  Title
                </th>
                <th scope="col" className="w-48 py-3.5 px-4 font-medium">
                  Topic / Pillar
                </th>
                <th scope="col" className="w-32 py-3.5 px-4 font-medium">
                  Difficulty
                </th>
                <th scope="col" className="w-28 py-3.5 pr-4 pl-2 text-right font-medium">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {paginatedProblems.map((problem) => {
                const solved = isSolved(problem.id);
                const isTargetNavigating = isPending && navigatingId === problem.id;
                const problemNum = problem.questionNumber || problem.order;
                const isReadyToRun = isProblemReadyToRun(problem);
                const isReadyToVisualize = isProblemReadyToVisualize(problem);

                return (
                  <tr
                    key={problem.id}
                    className={`group transition-colors ${
                      isReadyToRun
                        ? 'hover:bg-panel-hover/60'
                        : 'opacity-50 hover:opacity-75 bg-panel/20'
                    }`}
                  >
                    {/* Status Toggle / Icon */}
                    <td className="py-3 pl-4 pr-1 text-center">
                      <button
                        type="button"
                        onClick={() => toggleSolved(problem.id)}
                        title={solved ? 'Mark as Unsolved' : 'Mark as Solved'}
                        aria-label={solved ? `${problem.title} is Solved` : `${problem.title} is Unsolved`}
                        className="inline-flex cursor-pointer items-center justify-center transition-transform hover:scale-115"
                      >
                        {solved ? (
                          <CheckCircle2 className="h-4 w-4 text-easy" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted/40 group-hover:text-muted/80 transition-colors" />
                        )}
                      </button>
                    </td>

                    {/* Question Number */}
                    <td className="py-3 px-3 text-center text-xs font-mono text-muted group-hover:text-foreground transition-colors">
                      {problemNum ? `${problemNum}` : '—'}
                    </td>

                    {/* Title */}
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={(e) => isReadyToRun && handleNavigate(problem.id, e)}
                          disabled={!isReadyToRun}
                          className={`inline-flex items-center gap-2 font-medium transition-colors text-left ${
                            isReadyToRun
                              ? 'text-foreground hover:text-[#0A84FF] cursor-pointer'
                              : 'text-muted-foreground/80 cursor-not-allowed'
                          }`}
                          title={isReadyToRun ? problem.title : `${problem.title} (Pending data sync)`}
                        >
                          <span className="font-semibold text-[13px] sm:text-sm">
                            {problem.title}
                          </span>
                          {isTargetNavigating && (
                            <Loader2 className="h-3 w-3 animate-spin text-accent shrink-0" />
                          )}
                        </button>
                        {isReadyToRun ? (
                          <>
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.2 text-[10px] font-semibold text-emerald-400 select-none shadow-2xs"
                              title="Ready to Run: Supports Code Execution and Global Debugger"
                            >
                              <Play className="h-2 w-2 fill-emerald-400" />
                              <span>Ready to Run</span>
                            </span>
                            {isReadyToVisualize ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 border border-purple-500/30 px-2 py-0.2 text-[10px] font-semibold text-purple-400 select-none shadow-[0_0_8px_rgba(168,85,247,0.18)]"
                                title="Ready to Visualize: Features Interactive Canvas Visualizer"
                              >
                                <Eye className="h-2.5 w-2.5 text-purple-400" />
                                <span>Ready to Visualize</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-500/25 px-1.5 py-0.2 text-[9px] font-medium text-sky-400 select-none"
                                title="Global Debugger: Breakpoint stepping & variable inspection active (Custom Canvas pending)"
                              >
                                <span>Global Debugger</span>
                              </span>
                            )}
                          </>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-panel-border/70 border border-border px-1.5 py-0.2 text-[9px] font-medium text-muted select-none"
                            title="Pending data sync: Execution configuration or test cases not yet populated"
                          >
                            <Clock className="h-2 w-2" />
                            <span>Pending Sync</span>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Topic / Category */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center rounded-md bg-panel-border/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-fg group-hover:text-foreground transition-colors">
                        {problem.category}
                      </span>
                    </td>

                    {/* Difficulty */}
                    <td className="py-3 px-4">
                      {getDifficultyBadge(problem.difficulty)}
                    </td>

                    {/* Solve CTA */}
                    <td className="py-3 pr-4 pl-2 text-right">
                      {isReadyToRun ? (
                        <button
                          type="button"
                          onClick={(e) => handleNavigate(problem.id, e)}
                          disabled={isTargetNavigating}
                          className={`inline-flex items-center gap-1.5 rounded-lg bg-panel-border/90 px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-panel-hover hover:border-accent/30 border border-transparent active:scale-95 cursor-pointer shadow-xs ${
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
                              <ArrowRight className="h-3 w-3 text-muted group-hover:translate-x-0.5 transition-transform" />
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          title="Pending data sync (code execution unavailable)"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-panel-border/40 px-3 py-1.5 text-xs font-medium text-muted cursor-not-allowed border border-border/50 select-none"
                        >
                          <span>Pending</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View (< 640px) */}
        <div className="divide-y divide-border/60 sm:hidden">
          {paginatedProblems.map((problem) => {
            const solved = isSolved(problem.id);
            const isTargetNavigating = isPending && navigatingId === problem.id;
            const problemNum = problem.questionNumber || problem.order;
            const isReadyToRun = isProblemReadyToRun(problem);
            const isReadyToVisualize = isProblemReadyToVisualize(problem);

            return (
              <div
                key={problem.id}
                className={`flex flex-col gap-2 p-3 transition-colors ${
                  isReadyToRun
                    ? 'bg-panel/50 hover:bg-panel-hover'
                    : 'bg-panel/20 opacity-50 hover:opacity-75'
                }`}
              >
                {/* Top Row: Status, #, Title, and Difficulty */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleSolved(problem.id)}
                      aria-label={solved ? `${problem.title} is Solved` : `${problem.title} is Unsolved`}
                      className="cursor-pointer shrink-0 p-0.5"
                    >
                      {solved ? (
                        <CheckCircle2 className="h-4 w-4 text-easy" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted/50" />
                      )}
                    </button>
                    {problemNum && (
                      <span className="text-xs font-mono font-medium text-muted shrink-0">
                        #{problemNum}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => isReadyToRun && handleNavigate(problem.id, e)}
                      disabled={!isReadyToRun}
                      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-left truncate ${
                        isReadyToRun
                          ? 'text-foreground hover:text-[#0A84FF] cursor-pointer'
                          : 'text-muted-foreground/80 cursor-not-allowed'
                      }`}
                      title={isReadyToRun ? problem.title : `${problem.title} (Pending data sync)`}
                    >
                      <span className="truncate">{problem.title}</span>
                      {isReadyToRun ? (
                        <>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-1.5 py-0.2 text-[9px] font-semibold text-emerald-400 select-none shrink-0"
                            title="Ready to Run"
                          >
                            <Play className="h-1.5 w-1.5 fill-emerald-400" />
                            <span>Run</span>
                          </span>
                          {isReadyToVisualize ? (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 px-1.5 py-0.2 text-[9px] font-semibold text-purple-400 select-none shrink-0 shadow-[0_0_8px_rgba(168,85,247,0.18)]"
                              title="Ready to Visualize"
                            >
                              <Eye className="h-2 w-2 text-purple-400" />
                              <span>Visualize</span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/10 border border-sky-500/25 px-1 py-0.2 text-[8px] font-medium text-sky-400 select-none shrink-0"
                              title="Global Debugger"
                            >
                              <span>Debugger</span>
                            </span>
                          )}
                        </>
                      ) : (
                        <span
                          className="inline-flex items-center gap-0.5 rounded-full bg-panel-border/70 border border-border px-1.5 py-0.2 text-[8px] font-medium text-muted select-none shrink-0"
                          title="Pending data sync"
                        >
                          <span>Pending Sync</span>
                        </span>
                      )}
                      {isTargetNavigating && (
                        <Loader2 className="h-3 w-3 animate-spin text-accent shrink-0" />
                      )}
                    </button>
                  </div>
                  <div className="shrink-0">
                    {getDifficultyBadge(problem.difficulty)}
                  </div>
                </div>

                {/* Bottom Row: Category on left, Solve CTA on right */}
                <div className="flex items-center justify-between text-xs text-muted pt-0.5">
                  <span className="inline-flex items-center rounded-md bg-panel-border/80 px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-muted">
                    {problem.category}
                  </span>

                  {isReadyToRun ? (
                    <button
                      type="button"
                      onClick={(e) => handleNavigate(problem.id, e)}
                      disabled={isTargetNavigating}
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-panel-border/90 px-3 py-1 text-xs font-semibold text-foreground transition-all hover:bg-panel-hover active:scale-95 cursor-pointer shadow-xs ${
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
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1 rounded-lg bg-panel-border/40 px-2.5 py-1 text-[11px] font-medium text-muted cursor-not-allowed select-none"
                    >
                      <span>Pending</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between px-1 sm:px-2 py-2 text-xs text-muted">
        {/* Left: Range and Page Size */}
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-3">
          <span className="text-[11px] sm:text-xs">
            Showing <strong className="text-foreground font-semibold">{startIdx}</strong>–
            <strong className="text-foreground font-semibold">{endIdx}</strong> of{' '}
            <strong className="text-foreground font-semibold">{problems.length}</strong> problems
          </span>

          <div className="flex items-center gap-1 sm:border-l sm:border-border sm:pl-3">
            <span className="text-[11px] text-muted hidden xs:inline">Per page:</span>
            {[25, 50, 100].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                className={`rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-medium cursor-pointer transition-colors ${
                  pageSize === size
                    ? 'bg-panel-border text-foreground font-bold shadow-2xs'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {size}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPageSize(-1);
                setCurrentPage(1);
              }}
              className={`rounded-md px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-medium cursor-pointer transition-colors ${
                pageSize === -1
                  ? 'bg-panel-border text-foreground font-bold shadow-2xs'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              All
            </button>
          </div>
        </div>

        {/* Right: Page Buttons */}
        {pageSize !== -1 && totalPages > 1 && (
          <div className="flex items-center justify-center gap-1 pt-1 sm:pt-0 border-t border-border/40 sm:border-t-0">
            <button
              type="button"
              onClick={() => handlePageChange(1)}
              disabled={safeCurrentPage === 1}
              aria-label="First page"
              className="p-1 rounded-md text-muted hover:text-foreground hover:bg-panel disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(safeCurrentPage - 1)}
              disabled={safeCurrentPage === 1}
              aria-label="Previous page"
              className="p-1 rounded-md text-muted hover:text-foreground hover:bg-panel disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="px-2 font-mono text-[11px] sm:text-xs text-foreground font-medium">
              Page {safeCurrentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => handlePageChange(safeCurrentPage + 1)}
              disabled={safeCurrentPage === totalPages}
              aria-label="Next page"
              className="p-1 rounded-md text-muted hover:text-foreground hover:bg-panel disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(totalPages)}
              disabled={safeCurrentPage === totalPages}
              aria-label="Last page"
              className="p-1 rounded-md text-muted hover:text-foreground hover:bg-panel disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
