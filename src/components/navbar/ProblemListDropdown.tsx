'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Search,
  CheckCircle2,
  Circle,
  ListFilter,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { getAllProblems } from '@/problems/registry';
import { useProblemStore } from '@/lib/store/problem-store';
import { ProblemDef, Difficulty } from '@/types';

interface ProblemListDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  currentProblemId?: string;
}

export function ProblemListDropdown({
  isOpen,
  onClose,
  currentProblemId,
}: ProblemListDropdownProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const problems = useMemo(() => getAllProblems(), []);
  const isSolved = useProblemStore((state) => state.isSolved);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close on click outside panel
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        isOpen &&
        panelRef.current &&
        !panelRef.current.contains(e.target as Node)
      ) {
        // Check if the click was on the trigger button (avoid immediate toggle reopen)
        const target = e.target as HTMLElement;
        if (!target.closest('#problem-list-toggle-btn')) {
          onClose();
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  // Filter problems by search query and difficulty
  const filteredProblems = useMemo(() => {
    return problems.filter((problem) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        problem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        problem.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        problem.dataStructureCategory.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDifficulty =
        selectedDifficulty === 'all' ||
        problem.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();

      return matchesSearch && matchesDifficulty;
    });
  }, [problems, searchQuery, selectedDifficulty]);

  if (!isOpen) return null;

  const getDifficultyColor = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return 'text-easy';
      case 'Medium':
        return 'text-medium';
      case 'Hard':
        return 'text-hard';
      default:
        return 'text-muted';
    }
  };

  return (
    <>
      {/* Semi-transparent Backdrop overlay covering remainder of workspace on desktop */}
      <div
        className="fixed inset-0 top-0 sm:top-12 z-40 bg-black/50 backdrop-blur-[1px] animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Panel: Fullscreen w-[100vw] h-[100dvh] on Mobile, Anchored Sidebar on Desktop */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Problem List"
        className="fixed top-0 left-0 z-50 flex h-[100dvh] w-[100vw] max-w-full flex-col bg-background text-foreground shadow-2xl animate-in slide-in-from-left duration-200 sm:top-12 sm:h-[calc(100vh-3rem)] sm:w-[420px] sm:bg-panel sm:border-r sm:border-border overflow-hidden"
      >
        {/* Top Header with Obvious Close Button */}
        <div className="flex h-11 sm:h-12 items-center justify-between border-b border-border px-3 sm:px-4 select-none bg-panel sm:bg-transparent shrink-0">
          <div className="flex items-center gap-2">
            <ListFilter className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Problem List
            </h2>
            <span className="rounded bg-panel-border px-1.5 py-0.5 text-[11px] font-mono text-muted">
              {filteredProblems.length} / {problems.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Problem List"
            className="flex items-center gap-1 rounded-md border border-border sm:border-transparent bg-background/50 sm:bg-transparent px-2.5 py-1 text-xs font-medium text-foreground sm:text-muted transition-colors hover:border-border hover:bg-panel-hover hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5 text-muted sm:h-4 sm:w-4" />
            <span className="sm:hidden">Close</span>
          </button>
        </div>

        {/* Search & Filter Header */}
        <div className="border-b border-border p-3 space-y-2.5 bg-panel">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problems..."
              className="w-full rounded-md border border-border bg-background py-1.5 pr-8 pl-8.5 font-sans text-xs text-foreground placeholder:text-muted focus:border-lc-blue focus:ring-1 focus:ring-lc-blue/30 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-muted hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Quick Filter Pills (All, Easy, Medium, Hard) */}
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-muted text-[10px] uppercase font-mono mr-1">
              Filter:
            </span>
            {['all', 'easy', 'medium', 'hard'].map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`rounded px-2 py-0.5 font-medium capitalize transition-colors ${
                  selectedDifficulty === diff
                    ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                    : 'text-muted hover:text-foreground hover:bg-panel-hover'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* Problem List Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-border/40 select-none">
          {filteredProblems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <SlidersHorizontal className="h-8 w-8 text-muted/50 mb-2" />
              <p className="text-xs font-medium text-foreground">No problems found</p>
              <p className="text-[11px] text-muted mt-0.5">
                Try adjusting your search query or filter.
              </p>
            </div>
          ) : (
            filteredProblems.map((prob, index) => {
              const solved = isSolved(prob.id);
              const isActive = prob.id === currentProblemId;

              return (
                <Link
                  key={prob.id}
                  href={`/workspace/${prob.id}`}
                  onClick={onClose}
                  className={`w-full group flex items-center justify-between px-4 py-3 transition-colors text-left cursor-pointer ${
                    isActive
                      ? 'bg-panel-hover font-semibold'
                      : 'hover:bg-panel-hover/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    {/* Solved Status Indicator */}
                    <div className="shrink-0">
                      {solved ? (
                        <CheckCircle2 className="h-4 w-4 text-easy" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted/30" />
                      )}
                    </div>

                    {/* Problem Index & Title */}
                    <div className="truncate text-xs">
                      <span className="text-muted font-mono mr-1.5">
                        {index + 1}.
                      </span>
                      <span
                        className={`truncate ${
                          isActive
                            ? 'text-foreground font-semibold'
                            : 'text-foreground/90 group-hover:text-foreground'
                        }`}
                      >
                        {prob.title}
                      </span>
                    </div>
                  </div>

                  {/* Right: Difficulty badge & Arrow */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-[11px] font-medium ${getDifficultyColor(
                        prob.difficulty
                      )}`}
                    >
                      {prob.difficulty}
                    </span>
                    <ArrowRight className="h-3 w-3 text-muted/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* Footer: Library Navigation */}
        <div className="border-t border-border p-3 bg-panel flex items-center justify-between text-xs select-none">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-1.5 text-muted hover:text-foreground transition-colors font-medium"
          >
            <ListFilter className="h-3.5 w-3.5" />
            <span>Full Problem Library</span>
          </Link>

          <span className="text-[10px] font-mono text-muted">
            Esc to close
          </span>
        </div>
      </div>
    </>
  );
}
