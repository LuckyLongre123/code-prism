'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  X,
  Search,
  CheckCircle2,
  Circle,
  ListFilter,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Play,
  Eye,
} from 'lucide-react';
import { getAllProblems, isProblemReadyToRun, isProblemReadyToVisualize } from '@/problems/registry';
import { useProblemStore, CachedProblemItem } from '@/lib/store/problem-store';
import { Difficulty } from '@/types';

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
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'solved' | 'unsolved'>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [readyToVisualizeOnly, setReadyToVisualizeOnly] = useState<boolean>(true);
  const [readyToRunOnly, setReadyToRunOnly] = useState<boolean>(true);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  // Read problems from persisted cache store
  const cachedProblems = useProblemStore((state) => state.cachedProblems);
  const initProblemCache = useProblemStore((state) => state.initProblemCache);
  const isSolved = useProblemStore((state) => state.isSolved);

  // Initialize DB problem cache on mount (only fetches from DB once)
  useEffect(() => {
    initProblemCache();
  }, [initProblemCache]);

  const problems: CachedProblemItem[] = useMemo(() => {
    if (cachedProblems && cachedProblems.length >= 300) {
      return cachedProblems;
    }
    return getAllProblems().map((p) => ({
      id: p.id,
      slug: p.slug || p.id,
      title: p.title,
      questionNumber: p.questionNumber || p.order || 1,
      difficulty: p.difficulty,
      category: p.category,
      topic: p.category,
      visualizerType: p.visualizerType,
      isImplemented: p.isImplemented,
    }));
  }, [cachedProblems]);

  // Derive unique topics
  const availableTopics = useMemo(() => {
    const topicSet = new Set<string>();
    for (const p of problems) {
      const top = p.topic || p.category;
      if (top) topicSet.add(top);
    }
    const priority = [
      'Linked List',
      'Tree',
      'Graph',
      'Dynamic Programming',
      'Array',
      'String',
      'Stack',
      'Heap',
      'Binary Search',
      'Two Pointers',
      'Sliding Window',
    ];
    const list = Array.from(topicSet);
    list.sort((a, b) => {
      const aIdx = priority.findIndex((p) => a.toLowerCase().includes(p.toLowerCase()));
      const bIdx = priority.findIndex((p) => b.toLowerCase().includes(p.toLowerCase()));
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return a.localeCompare(b);
    });
    return list;
  }, [problems]);

  // Count active filters (checking against progressive disclosure defaults: readyToVisualizeOnly = true, readyToRunOnly = true)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedDifficulty !== 'all') count++;
    if (selectedStatus !== 'all') count++;
    if (selectedTopic !== 'all') count++;
    if (!readyToVisualizeOnly) count++;
    if (!readyToRunOnly) count++;
    return count;
  }, [selectedDifficulty, selectedStatus, selectedTopic, readyToVisualizeOnly, readyToRunOnly]);

  const handleResetFilters = () => {
    setSelectedDifficulty('all');
    setSelectedStatus('all');
    setSelectedTopic('all');
    setReadyToVisualizeOnly(true);
    setReadyToRunOnly(true);
    setSearchQuery('');
  };

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setSearchQuery('');
      setIsFilterOpen(false);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (isFilterOpen) {
          setIsFilterOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFilterOpen, onClose]);

  // Close on click outside panel
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        isOpen &&
        panelRef.current &&
        !panelRef.current.contains(e.target as Node)
      ) {
        const target = e.target as HTMLElement;
        if (!target.closest('#problem-list-toggle-btn')) {
          onClose();
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  // Close filter popover on click outside popover
  useEffect(() => {
    const handleFilterOutsideClick = (e: MouseEvent) => {
      if (
        isFilterOpen &&
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(e.target as Node) &&
        filterBtnRef.current &&
        !filterBtnRef.current.contains(e.target as Node)
      ) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleFilterOutsideClick);
    return () => document.removeEventListener('mousedown', handleFilterOutsideClick);
  }, [isFilterOpen]);

  // In-memory instant filtering
  const filteredProblems = useMemo(() => {
    return problems.filter((problem) => {
      // 1. Search Query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchesTitle = problem.title.toLowerCase().includes(q);
        const matchesCategory = (problem.category || '').toLowerCase().includes(q);
        const matchesTopic = (problem.topic || '').toLowerCase().includes(q);
        const matchesNum = String(problem.questionNumber).includes(q);
        if (!matchesTitle && !matchesCategory && !matchesTopic && !matchesNum) {
          return false;
        }
      }

      // 2. Difficulty
      if (selectedDifficulty !== 'all') {
        if (problem.difficulty.toLowerCase() !== selectedDifficulty.toLowerCase()) {
          return false;
        }
      }

      // 3. Status
      if (selectedStatus !== 'all') {
        const solved = isSolved(problem.id);
        if (selectedStatus === 'solved' && !solved) return false;
        if (selectedStatus === 'unsolved' && solved) return false;
      }

      // 4. Topic
      if (selectedTopic !== 'all') {
        const pTopic = (problem.topic || problem.category || '').toLowerCase();
        if (!pTopic.includes(selectedTopic.toLowerCase())) {
          return false;
        }
      }

      // 5. Progressive Disclosure Readiness filter
      if (readyToVisualizeOnly) {
        if (!isProblemReadyToVisualize(problem)) {
          return false;
        }
      } else if (readyToRunOnly) {
        if (!problem.isImplemented && !isProblemReadyToRun(problem)) {
          return false;
        }
      }

      return true;
    });
  }, [
    problems,
    searchQuery,
    selectedDifficulty,
    selectedStatus,
    selectedTopic,
    readyToVisualizeOnly,
    readyToRunOnly,
    isSolved,
  ]);

  // DOM Virtualization for Problem List items
  const rowVirtualizer = useVirtualizer({
    count: filteredProblems.length,
    getScrollElement: () => listContainerRef.current,
    estimateSize: () => 58,
    overscan: 6,
  });

  // Reset scroll to top when filters or search query change
  useEffect(() => {
    listContainerRef.current?.scrollTo({ top: 0 });
  }, [
    searchQuery,
    selectedDifficulty,
    selectedStatus,
    selectedTopic,
    readyToVisualizeOnly,
    readyToRunOnly,
  ]);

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
        className="fixed top-0 left-0 z-50 flex h-[100dvh] w-[100vw] max-w-full flex-col bg-background text-foreground shadow-2xl animate-in slide-in-from-left duration-200 sm:top-12 sm:h-[calc(100vh-3rem)] sm:w-[440px] sm:bg-panel sm:border-r sm:border-border overflow-hidden"
      >
        {/* Top Header with Close Button */}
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

        {/* Search & Filter Header with LeetCode Popover Filter */}
        <div className="relative border-b border-border p-3 space-y-2 bg-panel">
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search problems, topics..."
                className="w-full rounded-md border border-border bg-background py-1.5 pr-8 pl-8.5 font-sans text-xs text-foreground placeholder:text-muted focus:border-lc-blue focus:ring-1 focus:ring-lc-blue/30 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* LeetCode-style Filter Popover Trigger Button */}
            <div className="relative">
              <button
                ref={filterBtnRef}
                type="button"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-all shrink-0 cursor-pointer ${
                  activeFilterCount > 0 || isFilterOpen
                    ? 'border-accent/60 bg-accent/15 text-accent shadow-xs'
                    : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover'
                }`}
                aria-expanded={isFilterOpen}
                title="Filter Options"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Filter</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white px-1">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* LeetCode Popover Filter Box anchored to the button */}
              {isFilterOpen && (
                <div
                  ref={filterPopoverRef}
                  className="absolute right-0 top-full mt-2 w-[310px] max-w-[calc(100vw-2rem)] z-50 rounded-xl border border-border/80 bg-panel/95 p-3 shadow-2xl animate-in fade-in zoom-in-95 text-xs select-none backdrop-blur-xl"
                >
                  {/* Popover Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/80">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
                      <span>Filter Options</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="flex items-center gap-1 text-[11px] font-medium text-muted hover:text-foreground transition-colors cursor-pointer"
                      title="Reset all filters"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Status Section */}
                  <div className="mb-2.5">
                    <div className="text-[10px] uppercase font-mono tracking-wider text-muted mb-1">
                      Status
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'all', label: 'All', icon: null },
                        {
                          id: 'solved',
                          label: 'Solved',
                          icon: <CheckCircle2 className="h-3 w-3 text-easy" />,
                        },
                        {
                          id: 'unsolved',
                          label: 'Unsolved',
                          icon: <Circle className="h-3 w-3 text-muted/50" />,
                        },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedStatus(item.id as any)}
                          className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-md font-medium text-[11px] transition-colors cursor-pointer border ${
                            selectedStatus === item.id
                              ? 'border-accent/40 bg-accent/20 text-accent font-semibold shadow-xs'
                              : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty Section */}
                  <div className="mb-2.5">
                    <div className="text-[10px] uppercase font-mono tracking-wider text-muted mb-1">
                      Difficulty
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { id: 'all', label: 'All', color: 'text-foreground' },
                        { id: 'easy', label: 'Easy', color: 'text-easy' },
                        { id: 'medium', label: 'Medium', color: 'text-medium' },
                        { id: 'hard', label: 'Hard', color: 'text-hard' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedDifficulty(item.id)}
                          className={`flex items-center justify-center py-1 px-1 rounded-md font-medium text-[11px] transition-colors cursor-pointer border ${
                            selectedDifficulty === item.id
                              ? 'border-accent/40 bg-accent/20 text-foreground font-semibold shadow-xs'
                              : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          <span className={item.color}>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Topic / Category Section */}
                  <div className="mb-2.5">
                    <div className="flex items-center justify-between text-[10px] uppercase font-mono tracking-wider text-muted mb-1">
                      <span>Topic</span>
                      {selectedTopic !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setSelectedTopic('all')}
                          className="text-[10px] text-accent hover:underline lowercase font-sans cursor-pointer"
                        >
                          clear
                        </button>
                      )}
                    </div>
                    <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1 pr-1 custom-scrollbar">
                      <button
                        type="button"
                        onClick={() => setSelectedTopic('all')}
                        className={`py-0.5 px-1.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                          selectedTopic === 'all'
                            ? 'border-accent/40 bg-accent/20 text-accent font-semibold'
                            : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                        }`}
                      >
                        All
                      </button>
                      {availableTopics.slice(0, 16).map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() =>
                            setSelectedTopic(selectedTopic === topic ? 'all' : topic)
                          }
                          className={`py-0.5 px-1.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                            selectedTopic === topic
                              ? 'border-accent/40 bg-accent/20 text-accent font-semibold'
                              : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1. Primary Toggle: Ready to Visualize */}
                  <div className="pt-2 border-t border-border/80 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-purple-400 fill-purple-400/20" />
                        <span>Ready to Visualize</span>
                      </span>
                      <span className="text-[10px] text-muted">
                        Canvas visualizer available
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={readyToVisualizeOnly}
                      onClick={() => {
                        const next = !readyToVisualizeOnly;
                        setReadyToVisualizeOnly(next);
                        if (!next) {
                          setReadyToRunOnly(true);
                        }
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        readyToVisualizeOnly ? 'bg-purple-500' : 'bg-border'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          readyToVisualizeOnly ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* 2. Secondary Toggle: Ready to Run (Conditionally revealed when Ready to Visualize is OFF) */}
                  <div
                    className={`transition-all duration-300 ease-in-out ${
                      !readyToVisualizeOnly
                        ? 'opacity-100 max-h-16 pt-2 border-t border-border/80'
                        : 'opacity-0 max-h-0 overflow-hidden pointer-events-none'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                          <Play className="h-3 w-3 text-emerald-400 fill-emerald-400" />
                          <span>Ready to Run</span>
                        </span>
                        <span className="text-[10px] text-muted">
                          Execution & debugger ready
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={readyToRunOnly}
                        onClick={() => setReadyToRunOnly(!readyToRunOnly)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          readyToRunOnly ? 'bg-emerald-500' : 'bg-border'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            readyToRunOnly ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Filter Pills (All, Easy, Medium, Hard) */}
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1">
              {['all', 'easy', 'medium', 'hard'].map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`rounded px-2 py-0.5 font-medium capitalize transition-colors cursor-pointer ${
                    selectedDifficulty === diff
                      ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                      : 'text-muted hover:text-foreground hover:bg-panel-hover'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1 text-[11px] text-muted hover:text-accent transition-colors cursor-pointer"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                <span>Reset ({activeFilterCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Problem List Items (DOM Virtualized) */}
        <div
          ref={listContainerRef}
          className="flex-1 overflow-y-auto select-none relative"
        >
          {filteredProblems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <SlidersHorizontal className="h-8 w-8 text-muted/50 mb-2" />
              <p className="text-xs font-medium text-foreground">No problems found</p>
              <p className="text-[11px] text-muted mt-0.5">
                Try adjusting your search query or filter options.
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-3 px-3 py-1 text-xs font-medium text-accent border border-accent/40 rounded-md hover:bg-accent/10 transition-colors cursor-pointer"
                >
                  Reset all filters
                </button>
              )}
            </div>
          ) : (
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const prob = filteredProblems[virtualRow.index];
                if (!prob) return null;
                const solved = isSolved(prob.id);
                const isActive = prob.id === currentProblemId || prob.slug === currentProblemId;

                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <Link
                      href={`/workspace/${prob.slug || prob.id}`}
                      onClick={onClose}
                      className={`w-full group flex items-center justify-between px-4 py-3 transition-colors text-left cursor-pointer border-b border-border/40 ${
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

                        {/* Problem Index, Title & Topic */}
                        <div className="truncate text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="text-muted font-mono shrink-0">
                              {prob.questionNumber}.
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
                            {isProblemReadyToRun(prob) ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 text-emerald-400 px-1 py-0.2 text-[9px] font-medium">
                                  <Play className="h-2 w-2 fill-emerald-400" />
                                  <span>Run</span>
                                </span>
                                {isProblemReadyToVisualize(prob) ? (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-purple-500/15 text-purple-400 px-1 py-0.2 text-[9px] font-medium shadow-[0_0_8px_rgba(168,85,247,0.18)]">
                                    <Eye className="h-2 w-2" />
                                    <span>Visualize</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/15 text-sky-400 px-1 py-0.2 text-[8px] font-medium">
                                    <span>Debugger</span>
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="shrink-0 inline-flex items-center gap-0.5 rounded bg-panel-border text-muted px-1 py-0.2 text-[8px] font-medium">
                                <span>Pending</span>
                              </span>
                            )}
                          </div>
                          {prob.category && (
                            <div className="text-[10px] text-muted/70 truncate mt-0.5">
                              {prob.category}
                            </div>
                          )}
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
                  </div>
                );
              })}
            </div>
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
