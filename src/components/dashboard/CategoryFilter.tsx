'use client';

import React from 'react';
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
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Zap,
  Play,
  FileText,
  Eye,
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
  const isReadyActive = readyToRunOnly ?? readyToSolveOnly ?? false;
  const handleToggle = onToggleReadyToRun || onToggleReadyToSolve || (() => {});
  const activeCount = readyToRunCount ?? readyCount;

  const isVisualizeActive = readyToVisualizeOnly ?? false;
  const handleToggleVisualize = onToggleReadyToVisualize || (() => {});

  const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar) || DSA_PILLARS[0];
  const subCategories = currentPillar.categories;

  return (
    <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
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

      {/* 2. Secondary Filter Controls & Search */}
      <div className="flex flex-col gap-2 sm:gap-2.5 lg:flex-row lg:items-center lg:justify-between p-2 sm:p-2.5 rounded-xl border border-border bg-panel/75 backdrop-blur-xs">
        {/* Left Side: Ready to Solve Toggle, Synced Descriptions Toggle, Divider, Sub-Topics, Difficulty, and Status */}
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
              <span className="whitespace-nowrap font-medium text-xs">Ready to Visualize</span>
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

          {/* 2. Secondary Toggle: 'Ready to Run' (Progressive Disclosure - conditionally revealed with smooth transition when 'Ready to Visualize' is OFF) */}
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
              <span className="whitespace-nowrap font-medium text-xs">Ready to Run</span>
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

          {/* Clean visual separator between master toggle and standard filters */}
          <div className="hidden sm:block h-5 w-px bg-border/70 mx-0.5" />

          {/* Sub-Topics Pill/Dropdown (when a specific pillar with subcategories is active) */}
          {subCategories.length > 1 && (
            <div className="flex items-center gap-1 h-8 bg-background/80 rounded-lg px-1 border border-border text-xs max-w-full overflow-x-auto scrollbar-none">
              <span className="text-[10px] sm:text-[11px] font-medium text-muted pl-1 pr-0.5 shrink-0">Topic:</span>
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                  selectedCategory === 'All'
                    ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                All
              </button>
              {subCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                    : 'text-muted hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Difficulty Segmented Filter */}
          <div className="flex items-center gap-0.5 sm:gap-1 h-8 bg-background/80 rounded-lg px-1 border border-border text-xs">
            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => {
              const isSelected = selectedDifficulty === diff;
              const count = difficultyCounts[diff] ?? 0;

              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => onSelectDifficulty(diff)}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {diff === 'Easy' && <span className="h-1.5 w-1.5 rounded-full bg-easy" />}
                  {diff === 'Medium' && <span className="h-1.5 w-1.5 rounded-full bg-medium" />}
                  {diff === 'Hard' && <span className="h-1.5 w-1.5 rounded-full bg-hard" />}
                  <span>{diff}</span>
                  <span className="text-[10px] text-muted opacity-70 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-0.5 sm:gap-1 h-8 bg-background/80 rounded-lg px-1 border border-border text-xs">
            {(['All', 'Solved', 'Unsolved'] as const).map((status) => {
              const isSelected = selectedStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onSelectStatus(status)}
                  className={`rounded-md px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-panel-border text-foreground font-semibold shadow-2xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          {/* Clear Filters Button (conditional) */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-md h-8 px-2 text-xs font-medium text-muted hover:text-foreground bg-panel-border/50 hover:bg-panel-border transition-colors cursor-pointer"
              title="Reset all active filters"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>

        {/* Right Side: Prominent Search Input & Result Counter */}
        <div className="flex items-center gap-2 sm:gap-3 w-full lg:w-auto shrink-0">
          <div className="relative flex-1 lg:w-72">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
              <Search className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by title, #, or topic..."
              className="w-full rounded-lg border border-border bg-background py-1.5 pl-9 pr-8 text-xs sm:text-sm text-foreground placeholder:text-muted transition-all focus:border-accent focus:outline-hidden"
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

          <div className="inline-flex items-center whitespace-nowrap text-xs text-muted font-medium bg-background px-2.5 py-1.5 rounded-lg border border-border tabular-nums shrink-0">
            {totalFilteredCount} of {totalCount}
          </div>
        </div>
      </div>
    </div>
  );
}
