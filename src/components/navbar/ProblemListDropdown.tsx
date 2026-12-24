'use client';

import { DSA_PILLARS } from '@/lib/constants/dsa-pillars';
import {
  DEFAULT_WORKSPACE_DRAWER_FILTER_STATE,
  ProblemDifficultyFilter,
  ProblemFilterState,
  ProblemStatusFilter,
  computeDifficultyCounts,
  computePillarCounts,
  countActiveDrawerFilters,
  filterProblems,
  filterReadyProblems,
  hasActiveProblemFilters,
  isProblemVisualizable,
} from '@/lib/problems/problem-filters';
import { CachedProblemItem, useProblemStore } from '@/lib/store/problem-store';
import { getAllProblems } from '@/problems/registry';
import { Difficulty } from '@/types';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ListFilter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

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
  const [searchQuery, setSearchQuery] = useState(
    DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.searchQuery,
  );
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<ProblemDifficultyFilter>(
      DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedDifficulty,
    );
  const [selectedStatus, setSelectedStatus] = useState<ProblemStatusFilter>(
    DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedStatus,
  );
  const [selectedPillar, setSelectedPillar] = useState<string>(
    DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedPillar,
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(
    DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedCategory,
  );
  const [readyToVisualizeOnly, setReadyToVisualizeOnly] = useState<boolean>(
    DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.readyToVisualizeOnly,
  );
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const filterBtnRef = useRef<HTMLButtonElement>(null);

  // Read problems from persisted cache store
  const cachedProblems = useProblemStore((state) => state.cachedProblems);
  const initProblemCache = useProblemStore((state) => state.initProblemCache);
  const isSolved = useProblemStore((state) => state.isSolved);

  // Initialize DB problem cache on mount (only fetches from DB once)
  useEffect(() => {
    initProblemCache();
  }, [initProblemCache]);

  const allProblems: CachedProblemItem[] = useMemo(() => {
    if (cachedProblems && cachedProblems.length > 0) {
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

  // Hard-scope the Workspace drawer strictly to Ready problems only (runnable/debugger-ready and/or visualizer-ready).
  // Unready/disabled problems are permanently excluded from rows, search, topics, counts, and Reset.
  const readyProblems = useMemo(
    () => filterReadyProblems(allProblems),
    [allProblems],
  );

  // Total ready-to-visualize problems count within the ready pool
  const readyToVisualizeCount = useMemo(
    () => readyProblems.filter(isProblemVisualizable).length,
    [readyProblems],
  );

  // Overall pillar counts across the entire ready pool (used to hide empty pillars with 0 ready problems)
  const readyPoolPillarCounts = useMemo(
    () =>
      computePillarCounts(readyProblems, {
        readyToVisualizeOnly: false,
        readyToRunOnly: true,
        restrictToReadyPool: true,
      }),
    [readyProblems],
  );

  // Dynamic pillar counts reflecting active Visualize scope (matching /problems)
  const pillarCounts = useMemo(
    () =>
      computePillarCounts(readyProblems, {
        readyToVisualizeOnly,
        readyToRunOnly: true,
        restrictToReadyPool: true,
      }),
    [readyProblems, readyToVisualizeOnly],
  );

  // Sub-categories for currently selected pillar (scoped to categories present in readyProblems)
  const subCategories = useMemo(() => {
    if (selectedPillar === 'all') return [];
    const pillar = DSA_PILLARS.find((p) => p.id === selectedPillar);
    if (!pillar) return [];
    const readyCatSet = new Set(
      readyProblems.flatMap((p) => [p.category, p.topic].filter(Boolean) as string[]),
    );
    return pillar.categories.filter((cat) => readyCatSet.has(cat));
  }, [readyProblems, selectedPillar]);

  // Derive unique topics strictly from readyProblems
  const availableTopics = useMemo(() => {
    const topicSet = new Set<string>();
    for (const p of readyProblems) {
      const top = p.topic || p.category;
      if (top) topicSet.add(top);
    }
    const priority = [
      'Pointer Tracking',
      'Fast & Slow Pointers',
      'Implicit Linked Lists',
      'Mutation/Reordering',
      "Kadane's Algo & Prefix Sum",
      'Two Pointers',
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
  }, [readyProblems]);

  // Dynamic difficulty counts within current Visualize / Pillar / Topic scope
  const difficultyCounts = useMemo(
    () =>
      computeDifficultyCounts(readyProblems, {
        readyToVisualizeOnly,
        readyToRunOnly: true,
        restrictToReadyPool: true,
        selectedPillar,
        selectedCategory,
      }),
    [readyProblems, readyToVisualizeOnly, selectedPillar, selectedCategory],
  );

  const filterState: ProblemFilterState = useMemo(
    () => ({
      readyToVisualizeOnly,
      readyToRunOnly: true,
      selectedPillar,
      selectedCategory,
      selectedDifficulty,
      selectedStatus,
      searchQuery,
    }),
    [
      readyToVisualizeOnly,
      selectedPillar,
      selectedCategory,
      selectedDifficulty,
      selectedStatus,
      searchQuery,
    ],
  );

  const activeFilterCount = useMemo(
    () => countActiveDrawerFilters(filterState),
    [filterState],
  );

  const hasActiveFilters = useMemo(
    () => hasActiveProblemFilters(filterState),
    [filterState],
  );

  const handleResetFilters = () => {
    setReadyToVisualizeOnly(
      DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.readyToVisualizeOnly,
    );
    setSelectedPillar(DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedPillar);
    setSelectedCategory(DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedCategory);
    setSelectedDifficulty(
      DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedDifficulty,
    );
    setSelectedStatus(DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.selectedStatus);
    setSearchQuery(DEFAULT_WORKSPACE_DRAWER_FILTER_STATE.searchQuery);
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

  // Shared /problems-identical filtering strictly scoped to readyProblems
  const filteredProblems = useMemo(
    () =>
      filterProblems(readyProblems, filterState, isSolved, {
        restrictToReadyPool: true,
      }),
    [readyProblems, filterState, isSolved],
  );

  if (!isOpen) return null;

  const getDifficultyColor = (diff: Difficulty) => {
    switch (diff) {
      case 'Easy':
        return 'text-easy-text';
      case 'Medium':
        return 'text-medium-text';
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
            <span className="rounded bg-panel-border px-1.5 py-0.5 text-[11px] font-mono text-muted tabular-nums">
              {filteredProblems.length} / {readyProblems.length}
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

        {/* Search & Filter Header mirroring /problems controls */}
        <div className="relative border-b border-border p-3 space-y-2 bg-panel">
          <div className="flex items-center gap-1.5">
            {/* Search Input */}
            <div className="relative flex-1 flex items-center min-w-0">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search problems, topics..."
                className="w-full rounded-md border border-border bg-background py-1.5 pr-7 pl-8 font-sans text-xs text-foreground placeholder:text-muted focus:border-lc-blue focus:ring-1 focus:ring-lc-blue/30 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Primary Toggle Pill: Ready to Visualize (matches CategoryFilter styling) */}
            <button
              type="button"
              role="switch"
              aria-checked={readyToVisualizeOnly}
              aria-label="Filter by Ready to Visualize"
              onClick={() => setReadyToVisualizeOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-md h-8 px-2 text-xs font-semibold transition-all cursor-pointer border shadow-xs select-none shrink-0 ${
                readyToVisualizeOnly
                  ? 'bg-gradient-to-r from-purple-500/12 to-violet-500/12 dark:from-purple-500/15 dark:to-violet-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30 dark:border-purple-500/40 shadow-[0_0_12px_rgba(168,85,247,0.12)] dark:shadow-[0_0_12px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/20'
                  : 'bg-background/80 text-muted border-border hover:text-foreground hover:bg-panel-hover'
              }`}
              title={
                readyToVisualizeOnly
                  ? 'Ready to Visualize filter is ON (showing problems with custom canvas visualizers)'
                  : 'Showing all Ready-to-Run problems (click to filter for Visualizer Ready)'
              }
            >
              <Sparkles
                className={`h-3.5 w-3.5 transition-colors ${
                  readyToVisualizeOnly
                    ? 'text-purple-700 fill-purple-600/20 dark:text-purple-400 dark:fill-purple-400/20'
                    : 'text-muted'
                }`}
              />
              <span className="whitespace-nowrap font-medium text-[11px]">
                Visualize
              </span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                  readyToVisualizeOnly
                    ? 'bg-purple-500/15 text-purple-800 dark:bg-purple-500/25 dark:text-purple-300'
                    : 'bg-panel-border/80 text-muted'
                }`}
              >
                {readyToVisualizeCount}
              </span>
            </button>

            {/* LeetCode-style Filter Popover Trigger Button */}
            <div className="relative shrink-0">
              <button
                ref={filterBtnRef}
                type="button"
                id="drawer-filter-btn"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs font-medium transition-all shrink-0 cursor-pointer ${
                  activeFilterCount > 0 || isFilterOpen
                    ? 'border-accent/60 bg-accent/15 text-accent-text dark:text-accent shadow-xs'
                    : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover'
                }`}
                aria-expanded={isFilterOpen}
                title="Filter Options"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Filter</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-fg px-1">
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
                        { id: 'All' as ProblemStatusFilter, label: 'All', icon: null },
                        {
                          id: 'Solved' as ProblemStatusFilter,
                          label: 'Solved',
                          icon: <CheckCircle2 className="h-3 w-3 text-easy" />,
                        },
                        {
                          id: 'Unsolved' as ProblemStatusFilter,
                          label: 'Unsolved',
                          icon: <Circle className="h-3 w-3 text-muted/50" />,
                        },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedStatus(item.id)}
                          className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-md font-medium text-[11px] transition-colors cursor-pointer border ${
                            selectedStatus === item.id
                              ? 'border-accent/40 bg-accent/20 text-accent-text dark:text-accent font-semibold shadow-xs'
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
                        {
                          id: 'All' as ProblemDifficultyFilter,
                          label: 'All',
                          count: difficultyCounts.All,
                          color: 'text-foreground',
                        },
                        {
                          id: 'Easy' as ProblemDifficultyFilter,
                          label: 'Easy',
                          count: difficultyCounts.Easy,
                          color: 'text-easy-text',
                        },
                        {
                          id: 'Medium' as ProblemDifficultyFilter,
                          label: 'Medium',
                          count: difficultyCounts.Medium,
                          color: 'text-medium-text',
                        },
                        {
                          id: 'Hard' as ProblemDifficultyFilter,
                          label: 'Hard',
                          count: difficultyCounts.Hard,
                          color: 'text-hard',
                        },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedDifficulty(item.id)}
                          className={`flex items-center justify-center gap-0.5 py-1 px-1 rounded-md font-medium text-[10px] transition-colors cursor-pointer border ${
                            selectedDifficulty === item.id
                              ? 'border-accent/40 bg-accent/20 text-foreground font-semibold shadow-xs'
                              : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          <span className={item.color}>{item.label}</span>
                          <span className="text-[9px] text-muted tabular-nums">
                            ({item.count})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Topic / Category Section */}
                  <div className="mb-2.5">
                    <div className="flex items-center justify-between text-[10px] uppercase font-mono tracking-wider text-muted mb-1">
                      <span>Topic</span>
                      {selectedCategory !== 'All' && (
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('All')}
                          className="text-[10px] text-accent-text dark:text-accent hover:underline lowercase font-sans cursor-pointer"
                        >
                          clear
                        </button>
                      )}
                    </div>
                    <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1 pr-1 custom-scrollbar">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('All')}
                        className={`py-0.5 px-1.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                          selectedCategory === 'All'
                            ? 'border-accent/40 bg-accent/20 text-accent-text dark:text-accent font-semibold'
                            : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                        }`}
                      >
                        All
                      </button>
                      {availableTopics.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            const next =
                              selectedCategory === topic ? 'All' : topic;
                            setSelectedCategory(next);
                            if (next !== 'All') {
                              const matchedPillar = DSA_PILLARS.find((p) =>
                                p.categories.includes(next),
                              );
                              if (matchedPillar) {
                                setSelectedPillar(matchedPillar.id);
                              }
                            }
                          }}
                          className={`py-0.5 px-1.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                            selectedCategory === topic
                              ? 'border-accent/40 bg-accent/20 text-accent-text dark:text-accent font-semibold'
                              : 'border-border/60 bg-background/50 text-muted hover:text-foreground hover:bg-panel-hover'
                          }`}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ready to Visualize Toggle */}
                  <div className="pt-2 border-t border-border/80 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3 text-purple-700 fill-purple-600/20 dark:text-purple-400 dark:fill-purple-400/20" />
                        <span>Ready to Visualize</span>
                        <span className="rounded-full bg-panel-border px-1.5 py-0.2 text-[10px] font-mono text-muted tabular-nums">
                          {readyToVisualizeCount}
                        </span>
                      </span>
                      <span className="text-[10px] text-muted">
                        Interactive canvas visualizers
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={readyToVisualizeOnly}
                      aria-label="Filter by Ready to Visualize"
                      onClick={() =>
                        setReadyToVisualizeOnly(!readyToVisualizeOnly)
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        readyToVisualizeOnly ? 'bg-purple-500' : 'bg-border'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          readyToVisualizeOnly
                            ? 'translate-x-4'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Pillar Filter Strip (scoped to pillars with Ready problems, mirroring /problems) */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
            {DSA_PILLARS.filter(
              (pillar) =>
                pillar.id === 'all' ||
                (readyPoolPillarCounts[pillar.id] ?? 0) > 0 ||
                selectedPillar === pillar.id,
            ).map((pillar) => {
              const isActive = selectedPillar === pillar.id;
              const count = pillarCounts[pillar.id] ?? 0;

              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => {
                    setSelectedPillar(pillar.id);
                    setSelectedCategory('All');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-all shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-panel-border text-foreground font-semibold border-accent/40 shadow-2xs'
                      : 'bg-background/70 text-muted border-border hover:bg-panel-hover hover:text-foreground'
                  }`}
                >
                  <span className="whitespace-nowrap">{pillar.shortLabel}</span>
                  <span
                    className={`rounded-full px-1 py-0.2 text-[9px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-accent/15 text-accent-text dark:text-accent'
                        : 'bg-panel-border/80 text-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Secondary Sub-Category Pills when a specific Pillar is selected */}
          {selectedPillar !== 'all' && subCategories.length > 0 && (
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium transition-all shrink-0 cursor-pointer border ${
                  selectedCategory === 'All'
                    ? 'bg-panel-hover text-foreground font-semibold border-border'
                    : 'bg-background/50 text-muted border-border/70 hover:text-foreground hover:bg-panel-hover'
                }`}
              >
                All
              </button>
              {subCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium transition-all shrink-0 cursor-pointer border ${
                    selectedCategory === cat
                      ? 'bg-panel-hover text-foreground font-semibold border-border'
                      : 'bg-background/50 text-muted border-border/70 hover:text-foreground hover:bg-panel-hover'
                  }`}
                >
                  <span className="whitespace-nowrap">{cat}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Filter Pills (All, Easy, Medium, Hard) & Reset */}
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1">
              {(['All', 'Easy', 'Medium', 'Hard'] as ProblemDifficultyFilter[]).map(
                (diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                      selectedDifficulty === diff
                        ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                        : 'text-muted hover:text-foreground hover:bg-panel-hover'
                    }`}
                  >
                    {diff}
                  </button>
                ),
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1 text-[11px] text-muted hover:text-accent-text dark:hover:text-accent transition-colors cursor-pointer"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                <span>
                  Reset{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Problem List Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-border/40 select-none">
          {filteredProblems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <SlidersHorizontal className="h-8 w-8 text-muted/50 mb-2" />
              <p className="text-xs font-medium text-foreground">No problems found</p>
              <p className="text-[11px] text-muted mt-0.5">
                {readyToVisualizeOnly
                  ? 'No visualizer-ready problems match your filter. Try turning Visualize off or resetting filters.'
                  : 'Try adjusting your search query or filter options.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-3 px-3 py-1 text-xs font-medium text-accent-text dark:text-accent border border-accent/40 rounded-md hover:bg-accent/10 transition-colors cursor-pointer"
                >
                  Reset all filters
                </button>
              )}
            </div>
          ) : (
            filteredProblems.map((prob) => {
              const solved =
                isSolved(prob.id) || (prob.slug ? isSolved(prob.slug) : false);
              const isActive =
                prob.id === currentProblemId || prob.slug === currentProblemId;

              return (
                <Link
                  key={prob.id}
                  href={`/workspace/${prob.slug || prob.id}`}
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
                        {/* <div className="flex items-center gap-1 shrink-0">
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 px-1 py-0.2 text-[9px] font-medium">
                            <Play className="h-2 w-2 fill-emerald-700 dark:fill-emerald-400" />
                            <span>Run</span>
                          </span>
                          {isProblemVisualizable(prob) ? (
                            <span className="inline-flex items-center gap-0.5 rounded bg-purple-500/12 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400 px-1 py-0.2 text-[9px] font-medium shadow-[0_0_8px_rgba(168,85,247,0.12)] dark:shadow-[0_0_8px_rgba(168,85,247,0.18)]">
                              <Eye className="h-2 w-2" />
                              <span>Visualize</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/12 dark:bg-sky-500/15 text-sky-800 dark:text-sky-400 px-1 py-0.2 text-[8px] font-medium">
                              <span>Debugger</span>
                            </span>
                          )}
                        </div> */}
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
                        prob.difficulty,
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
            href="/problems"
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
