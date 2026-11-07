'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  X,
  Layers,
  FileCode,
  ArrowLeftRight,
  GitCommit,
  GitFork,
  Share2,
  Cpu,
  Binary,
  Undo2,
  Boxes,
  RotateCcw,
  Sparkles,
  Play,
  Filter,
  CheckCircle2,
  BarChart2,
  Tag,
} from 'lucide-react';
import { Category, Difficulty } from '@/types';
import { DSA_PILLARS, DsaPillar } from '@/lib/constants/dsa-pillars';

export type CategoryFilterType = 'All Problems' | Category;

export interface CategoryFilterProps {
  categories?: CategoryFilterType[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  selectedPillar: string;
  onSelectPillar: (pillarId: string) => void;
  selectedDifficulty: 'All' | Difficulty;
  onSelectDifficulty: (diff: 'All' | Difficulty) => void;
  selectedStatus: 'All' | 'Solved' | 'Unsolved';
  onSelectStatus: (status: 'All' | 'Solved' | 'Unsolved') => void;
  readyToRunOnly?: boolean;
  onToggleReadyToRun?: (readyOnly: boolean) => void;
  readyToRunCount?: number;
  readyToVisualizeOnly?: boolean;
  onToggleReadyToVisualize?: (readyOnly: boolean) => void;
  readyToVisualizeCount?: number;
  // Backward compatibility
  readyToSolveOnly?: boolean;
  onToggleReadyToSolve?: (readyOnly: boolean) => void;
  readyCount?: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  pillarCounts: Record<string, number>;
  difficultyCounts: Record<string, number>;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  totalFilteredCount: number;
  totalCount: number;
}

function getPillarIcon(iconName: string) {
  switch (iconName) {
    case 'FileCode':
      return <FileCode className="h-4 w-4 shrink-0" />;
    case 'ArrowLeftRight':
      return <ArrowLeftRight className="h-4 w-4 shrink-0" />;
    case 'GitCommit':
      return <GitCommit className="h-4 w-4 shrink-0" />;
    case 'GitFork':
      return <GitFork className="h-4 w-4 shrink-0" />;
    case 'Share2':
      return <Share2 className="h-4 w-4 shrink-0" />;
    case 'Cpu':
      return <Cpu className="h-4 w-4 shrink-0" />;
    case 'Binary':
      return <Binary className="h-4 w-4 shrink-0" />;
    case 'Undo2':
      return <Undo2 className="h-4 w-4 shrink-0" />;
    case 'Boxes':
      return <Boxes className="h-4 w-4 shrink-0" />;
    default:
      return <Layers className="h-4 w-4 shrink-0" />;
  }
}

export function CategoryFilter({
  selectedCategory,
  onSelectCategory,
  selectedPillar,
  onSelectPillar,
  selectedDifficulty,
  onSelectDifficulty,
  selectedStatus,
  onSelectStatus,
  readyToRunOnly,
  onToggleReadyToRun,
  readyToRunCount,
  readyToVisualizeOnly,
  onToggleReadyToVisualize,
  readyToVisualizeCount,
  readyToSolveOnly,
  onToggleReadyToSolve,
  readyCount,
  searchQuery,
  onSearchChange,
  pillarCounts,
  difficultyCounts,
  onResetFilters,
  hasActiveFilters,
  totalFilteredCount,
  totalCount,
}: CategoryFilterProps) {
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const filterBtnRef = useRef<HTMLButtonElement>(null);

  const isReadyActive = readyToRunOnly ?? readyToSolveOnly ?? false;
  const handleToggle = onToggleReadyToRun || onToggleReadyToSolve || (() => {});
  const activeCount = readyToRunCount ?? readyCount;

  const isVisualizeActive = readyToVisualizeOnly ?? false;
  const handleToggleVisualize = onToggleReadyToVisualize || (() => {});

  // Close filter popover on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFilterOpen) {
        setIsFilterOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFilterOpen]);

  // Close filter popover on click outside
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

  // Active filter count for popover badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedStatus !== 'All') count++;
    if (selectedDifficulty !== 'All') count++;
    if (selectedCategory !== 'All') count++;
    return count;
  }, [selectedStatus, selectedDifficulty, selectedCategory]);

  return (
    <div className={`flex flex-col gap-2 sm:gap-2.5 w-full relative ${isFilterOpen ? 'z-40' : 'z-20'}`}>
      {/* 1. Main DSA Pillars Segmented Bar (Smooth Edge-to-Edge Touch Scrolling on Mobile) */}
      <div className="relative w-full">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1.5 -mx-3 px-3 sm:mx-0 sm:px-0 scroll-smooth touch-pan-x overscroll-x-contain">
          {DSA_PILLARS.map((pillar) => {
            const isActive = selectedPillar === pillar.id;
            const count = pillarCounts[pillar.id] ?? 0;

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => {
                  onSelectPillar(pillar.id);
                  onSelectCategory('All');
                }}
                className={`group inline-flex items-center gap-1.5 sm:gap-2 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5 text-xs font-medium transition-all shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-panel-border text-foreground font-semibold border-accent/40 shadow-xs'
                    : 'bg-panel/60 text-muted border-border hover:bg-panel hover:text-foreground'
                }`}
              >
                <span className={isActive ? 'text-accent' : 'text-muted group-hover:text-foreground transition-colors'}>
                  {getPillarIcon(pillar.icon)}
                </span>
                <span className="whitespace-nowrap">{pillar.label}</span>
                <span
                  className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-accent/15 text-accent'
                      : 'bg-panel-border/80 text-muted group-hover:text-foreground'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Secondary Filter Controls & Search (LeetCode Style Clean Action Bar) */}
      <div className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-2 sm:p-2.5 rounded-xl border border-border bg-panel/75 backdrop-blur-xs relative ${isFilterOpen ? 'z-50' : 'z-20'}`}>
        {/* Search Input */}
        <div className="relative flex-1 sm:max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search problems by title, topic, or #..."
            className="w-full rounded-lg border border-border bg-background py-1.5 pl-9 pr-8 text-xs sm:text-sm text-foreground placeholder:text-muted transition-all focus:border-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-muted hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right Actions: Master Toggles, Filter Popover Button, and Counter */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* 1. Primary Toggle: 'Ready to Visualize' */}
          {onToggleReadyToVisualize && (
            <button
              type="button"
              role="switch"
              aria-checked={isVisualizeActive}
              onClick={() => handleToggleVisualize(!isVisualizeActive)}
              className={`inline-flex items-center gap-2 rounded-lg h-8 px-2.5 sm:px-3 text-xs font-semibold transition-all cursor-pointer border shadow-xs select-none ${
                isVisualizeActive
                  ? 'bg-gradient-to-r from-purple-500/15 to-violet-500/15 text-purple-400 border-purple-500/40 shadow-[0_0_12px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/20'
                  : 'bg-background/80 text-muted border-border hover:text-foreground hover:bg-panel'
              }`}
              title={
                isVisualizeActive
                  ? 'Ready to Visualize filter is ON (showing problems with custom canvas visualizers)'
                  : 'Click to filter for Ready to Visualize problems'
              }
            >
              <Sparkles className={`h-3.5 w-3.5 transition-colors ${isVisualizeActive ? 'text-purple-400 fill-purple-400/20' : 'text-muted'}`} />
              <span className="whitespace-nowrap font-medium text-xs hidden xs:inline">Ready to Visualize</span>
              <span className="whitespace-nowrap font-medium text-xs xs:hidden">Visualize</span>
              {readyToVisualizeCount !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                    isVisualizeActive
                      ? 'bg-purple-500/25 text-purple-300'
                      : 'bg-panel-border/80 text-muted'
                  }`}
                >
                  {readyToVisualizeCount}
                </span>
              )}
              <span
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ${
                  isVisualizeActive ? 'bg-purple-500' : 'bg-muted/30'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                    isVisualizeActive ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          )}

          {/* 2. Secondary Toggle: 'Ready to Run' (Progressive Disclosure) */}
          <div
            className={`transition-all duration-300 ease-in-out flex items-center ${
              !isVisualizeActive
                ? 'opacity-100 max-w-[240px] scale-100 pointer-events-auto'
                : 'opacity-0 max-w-0 scale-95 pointer-events-none overflow-hidden'
            }`}
          >
            <button
              type="button"
              role="switch"
              aria-checked={isReadyActive}
              onClick={() => handleToggle(!isReadyActive)}
              className={`inline-flex items-center gap-2 rounded-lg h-8 px-2.5 sm:px-3 text-xs font-semibold transition-all cursor-pointer border shadow-xs select-none whitespace-nowrap ${
                isReadyActive
                  ? 'bg-gradient-to-r from-emerald-500/15 to-teal-500/15 text-emerald-400 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/20'
                  : 'bg-background/80 text-muted border-border hover:text-foreground hover:bg-panel'
              }`}
              title={
                isReadyActive
                  ? 'Ready to Run filter is ON (showing problems with valid executionConfig & testCases)'
                  : 'Click to show all problems including pending sync'
              }
            >
              <Play className={`h-3 w-3 transition-colors ${isReadyActive ? 'text-emerald-400 fill-emerald-400' : 'text-muted'}`} />
              <span className="whitespace-nowrap font-medium text-xs hidden xs:inline">Ready to Run</span>
              <span className="whitespace-nowrap font-medium text-xs xs:hidden">Run</span>
              {activeCount !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                    isReadyActive
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-panel-border/80 text-muted'
                  }`}
                >
                  {activeCount}
                </span>
              )}
              <span
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ${
                  isReadyActive ? 'bg-emerald-500' : 'bg-muted/30'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                    isReadyActive ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* 3. Sleek Advanced Filter Button with Funnel Icon & Dropdown Popover */}
          <div className={`relative ${isFilterOpen ? 'z-50' : ''}`}>
            <button
              ref={filterBtnRef}
              type="button"
              id="catalog-filter-btn"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-all shrink-0 cursor-pointer ${
                activeFilterCount > 0 || isFilterOpen
                  ? 'border-accent/60 bg-accent/15 text-accent shadow-xs'
                  : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel'
              }`}
              aria-expanded={isFilterOpen}
              title="Filter Options"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white px-1">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Structured Popover / Modal (LeetCode Style) */}
            {isFilterOpen && (
              <>
                {/* Mobile Backdrop Overlay (< sm) */}
                <div
                  className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs sm:hidden animate-in fade-in duration-150"
                  onClick={() => setIsFilterOpen(false)}
                  aria-hidden="true"
                />

                {/* Popover Card */}
                <div
                  ref={filterPopoverRef}
                  id="catalog-filter-popover"
                  role="dialog"
                  aria-label="Filter Options"
                  className="fixed inset-x-4 top-1/2 -translate-y-1/2 sm:translate-y-0 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 z-50 rounded-xl border border-zinc-700 bg-zinc-900/98 p-3.5 shadow-2xl animate-in fade-in zoom-in-95 text-xs select-none backdrop-blur-xl sm:w-88 max-w-full text-foreground"
                >
                  {/* Popover Header */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/70">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground text-sm">
                      <Filter className="h-4 w-4 text-accent" />
                      <span>Filter Options</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectStatus('All');
                            onSelectDifficulty('All');
                            onSelectCategory('All');
                          }}
                          className="flex items-center gap-1 text-[11px] font-medium text-accent hover:underline cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Clear</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsFilterOpen(false)}
                        className="p-1 rounded-md text-muted hover:text-foreground hover:bg-panel transition-colors cursor-pointer"
                        aria-label="Close filter popover"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Clean Row-Based Tabular Layout */}
                  <div className="space-y-1 py-1">
                    {/* Row 1: [Icon] Status -> Dropdown [All/Solved/Unsolved] */}
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-foreground shrink-0">
                        <CheckCircle2 className="h-4 w-4 text-easy shrink-0" />
                        <span>Status</span>
                      </div>
                      <select
                        id="filter-status-select"
                        value={selectedStatus}
                        onChange={(e) => onSelectStatus(e.target.value as 'All' | 'Solved' | 'Unsolved')}
                        className="h-8 w-40 sm:w-44 rounded-lg border border-border/80 bg-background px-2.5 text-xs text-foreground focus:outline-none focus:border-accent cursor-pointer"
                        aria-label="Filter by Status"
                      >
                        <option value="All">All Status</option>
                        <option value="Solved">Solved</option>
                        <option value="Unsolved">Unsolved</option>
                      </select>
                    </div>

                    {/* Row 2: [Icon] Difficulty -> Dropdown [All/Easy/Medium/Hard] */}
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-foreground shrink-0">
                        <BarChart2 className="h-4 w-4 text-medium shrink-0" />
                        <span>Difficulty</span>
                      </div>
                      <select
                        id="filter-difficulty-select"
                        value={selectedDifficulty}
                        onChange={(e) => onSelectDifficulty(e.target.value as 'All' | Difficulty)}
                        className="h-8 w-40 sm:w-44 rounded-lg border border-border/80 bg-background px-2.5 text-xs text-foreground focus:outline-none focus:border-accent cursor-pointer"
                        aria-label="Filter by Difficulty"
                      >
                        <option value="All">All ({difficultyCounts.All ?? 0})</option>
                        <option value="Easy">Easy ({difficultyCounts.Easy ?? 0})</option>
                        <option value="Medium">Medium ({difficultyCounts.Medium ?? 0})</option>
                        <option value="Hard">Hard ({difficultyCounts.Hard ?? 0})</option>
                      </select>
                    </div>

                    {/* Row 3: [Icon] Topics -> Dropdown [Select Topic...] */}
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-foreground shrink-0">
                        <Tag className="h-4 w-4 text-accent shrink-0" />
                        <span>Topics</span>
                      </div>
                      <select
                        id="filter-topic-select"
                        value={selectedCategory}
                        onChange={(e) => {
                          const cat = e.target.value;
                          onSelectCategory(cat);
                          if (cat !== 'All') {
                            const matchedPillar = DSA_PILLARS.find((p) => p.categories.includes(cat));
                            if (matchedPillar && selectedPillar !== matchedPillar.id) {
                              onSelectPillar(matchedPillar.id);
                            }
                          }
                        }}
                        className="h-8 w-40 sm:w-44 rounded-lg border border-border/80 bg-background px-2.5 text-xs text-foreground focus:outline-none focus:border-accent cursor-pointer truncate"
                        aria-label="Filter by Topic"
                      >
                        <option value="All">All Topics</option>
                        {DSA_PILLARS.filter((p) => p.id !== 'all').map((pillar) => (
                          <optgroup key={pillar.id} label={pillar.label}>
                            {pillar.categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    {/* Row 4: Ready to Visualize Toggle */}
                    {onToggleReadyToVisualize && (
                      <div className="flex items-center justify-between gap-3 pt-2.5 pb-1 border-t border-border/60">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-purple-400 shrink-0 fill-purple-400/20" />
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-foreground">Ready to Visualize</span>
                            <span className="text-[10px] text-muted leading-tight">Interactive canvas visualizers</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {readyToVisualizeCount !== undefined && (
                            <span
                              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                                isVisualizeActive
                                  ? 'bg-purple-500/25 text-purple-300'
                                  : 'bg-panel-border/80 text-muted'
                              }`}
                            >
                              {readyToVisualizeCount}
                            </span>
                          )}
                          <button
                            type="button"
                            role="switch"
                            id="popover-toggle-ready-to-visualize"
                            aria-checked={isVisualizeActive}
                            onClick={() => handleToggleVisualize(!isVisualizeActive)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              isVisualizeActive ? 'bg-purple-500' : 'bg-muted/30'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                isVisualizeActive ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Row 5: Ready to Run Toggle (revealed when Ready to Visualize is OFF) */}
                    {onToggleReadyToRun && !isVisualizeActive && (
                      <div className="flex items-center justify-between gap-3 pt-2 pb-1 border-t border-border/40 animate-in fade-in duration-200">
                        <div className="flex items-center gap-2">
                          <Play className="h-4 w-4 text-emerald-400 shrink-0 fill-emerald-400/20" />
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-foreground">Ready to Run</span>
                            <span className="text-[10px] text-muted leading-tight">Execution &amp; debugger ready</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {activeCount !== undefined && (
                            <span
                              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                                isReadyActive
                                  ? 'bg-emerald-500/25 text-emerald-300'
                                  : 'bg-panel-border/80 text-muted'
                              }`}
                            >
                              {activeCount}
                            </span>
                          )}
                          <button
                            type="button"
                            role="switch"
                            id="popover-toggle-ready-to-run"
                            aria-checked={isReadyActive}
                            onClick={() => handleToggle(!isReadyActive)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              isReadyActive ? 'bg-emerald-500' : 'bg-muted/30'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                isReadyActive ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Popover Footer with Reset & Done */}
                  <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/70">
                    <button
                      type="button"
                      id="filter-reset-btn"
                      onClick={() => {
                        onResetFilters();
                        setIsFilterOpen(false);
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-muted hover:text-foreground rounded-md hover:bg-panel transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset All</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFilterOpen(false)}
                      className="px-3.5 py-1 text-xs font-semibold rounded-md bg-accent text-white hover:bg-accent-hover transition-colors cursor-pointer shadow-xs"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Total Filtered Count */}
          <div className="inline-flex items-center whitespace-nowrap text-xs text-muted font-medium bg-background px-2.5 py-1.5 rounded-lg border border-border tabular-nums shrink-0">
            {totalFilteredCount} of {totalCount}
          </div>
        </div>
      </div>
    </div>
  );
}
