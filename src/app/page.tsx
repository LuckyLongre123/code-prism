'use client';

import React, { useMemo, useState } from 'react';
import { CategoryFilter } from '@/components/dashboard/CategoryFilter';
import { ProblemTable } from '@/components/dashboard/ProblemTable';
import { Navbar } from '@/components/navbar/Navbar';
import { getAllProblems } from '@/problems/registry';
import { Difficulty } from '@/types';
import { DSA_PILLARS } from '@/lib/constants/dsa-pillars';
import { useProblemStore } from '@/lib/store/problem-store';
import { Database, ShieldAlert } from 'lucide-react';

export default function ProblemLibraryPage() {
  const allProblems = useMemo(() => getAllProblems(), []);
  const isSolved = useProblemStore((state) => state.isSolved);

  // Filter States:
  // - readyToSolveOnly defaults to true so initial view shows only curated, ready problems
  const [readyToSolveOnly, setReadyToSolveOnly] = useState<boolean>(true);
  const [selectedPillar, setSelectedPillar] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | Difficulty>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | 'Solved' | 'Unsolved'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Total ready-to-solve problems count (curated / implemented)
  const readyCount = useMemo(
    () => allProblems.filter((p) => p.isImplemented).length,
    [allProblems]
  );

  const handleToggleReady = (enabled: boolean) => {
    setReadyToSolveOnly(enabled);
  };

  // 1. Pillar counts (reflecting active scope)
  const pillarCounts = useMemo(() => {
    const baseProblems = readyToSolveOnly
      ? allProblems.filter((p) => p.isImplemented)
      : allProblems;
    const counts: Record<string, number> = { all: baseProblems.length };
    for (const pillar of DSA_PILLARS) {
      if (pillar.id === 'all') continue;
      counts[pillar.id] = baseProblems.filter((p) =>
        pillar.categories.includes(p.category)
      ).length;
    }
    return counts;
  }, [allProblems, readyToSolveOnly]);

  // 2. Difficulty counts within current pillar / category filter
  const difficultyCounts = useMemo(() => {
    const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar);
    const scopeProblems = allProblems.filter((p) => {
      if (readyToSolveOnly && !p.isImplemented) return false;
      if (selectedPillar !== 'all' && currentPillar) {
        if (!currentPillar.categories.includes(p.category)) return false;
      }
      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      return true;
    });

    return {
      All: scopeProblems.length,
      Easy: scopeProblems.filter((p) => p.difficulty === 'Easy').length,
      Medium: scopeProblems.filter((p) => p.difficulty === 'Medium').length,
      Hard: scopeProblems.filter((p) => p.difficulty === 'Hard').length,
    };
  }, [allProblems, readyToSolveOnly, selectedPillar, selectedCategory]);

  // 3. Filtered problems
  const filteredProblems = useMemo(() => {
    const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar);
    const query = searchQuery.toLowerCase().trim();

    return allProblems.filter((problem) => {
      // 0a. Ready to Solve filter
      if (readyToSolveOnly && !problem.isImplemented) {
        return false;
      }

      // 1. Pillar match
      if (selectedPillar !== 'all' && currentPillar) {
        if (!currentPillar.categories.includes(problem.category)) return false;
      }

      // 2. Sub-Category match
      if (selectedCategory !== 'All' && problem.category !== selectedCategory) {
        return false;
      }

      // 3. Difficulty match
      if (selectedDifficulty !== 'All' && problem.difficulty !== selectedDifficulty) {
        return false;
      }

      // 4. Status match
      if (selectedStatus === 'Solved' && !isSolved(problem.id)) {
        return false;
      }
      if (selectedStatus === 'Unsolved' && isSolved(problem.id)) {
        return false;
      }

      // 5. Search match
      if (query !== '') {
        const titleMatch = problem.title.toLowerCase().includes(query);
        const categoryMatch = problem.category.toLowerCase().includes(query);
        const idMatch = problem.id.toLowerCase().includes(query);
        const diffMatch = problem.difficulty.toLowerCase().includes(query);
        const numMatch = problem.questionNumber ? String(problem.questionNumber).includes(query) : false;

        if (!titleMatch && !categoryMatch && !idMatch && !diffMatch && !numMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    allProblems,
    readyToSolveOnly,
    selectedPillar,
    selectedCategory,
    selectedDifficulty,
    selectedStatus,
    searchQuery,
    isSolved,
  ]);

  const hasActiveFilters =
    !readyToSolveOnly ||
    selectedPillar !== 'all' ||
    selectedCategory !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedStatus !== 'All' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setReadyToSolveOnly(true);
    setSelectedPillar('all');
    setSelectedCategory('All');
    setSelectedDifficulty('All');
    setSelectedStatus('All');
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 sm:px-6 sm:py-5 flex flex-col gap-3 sm:gap-4">
        {/* Header Hero Section */}
        <div className="flex flex-col gap-1 sm:gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Problem Catalogue
            </h1>

            <div className="hidden sm:flex items-center gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1 bg-panel border border-border px-2.5 py-0.5 rounded-md font-medium">
                <Database className="h-3 w-3 text-easy" />
                <span>Memory Heap Live</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-panel border border-border px-2.5 py-0.5 rounded-md font-medium">
                <ShieldAlert className="h-3 w-3 text-hard" />
                <span>Buggy Code Sandboxed</span>
              </span>
            </div>
          </div>

          <p className="text-xs text-muted leading-relaxed sm:text-sm max-w-3xl">
            Select any problem to debug your code in a Web Worker sandbox, inspect live memory-heap allocations,
            catch orphaned pointers, and step through executions frame by frame.
          </p>
        </div>

        {/* Filter Controls (Pillars, Topic, Difficulty, Status, Search, Ready to Solve & Synced Toggles) */}
        <CategoryFilter
          selectedPillar={selectedPillar}
          onSelectPillar={setSelectedPillar}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          selectedStatus={selectedStatus}
          onSelectStatus={setSelectedStatus}
          readyToSolveOnly={readyToSolveOnly}
          onToggleReadyToSolve={handleToggleReady}
          readyCount={readyCount}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          pillarCounts={pillarCounts}
          difficultyCounts={difficultyCounts}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
          totalFilteredCount={filteredProblems.length}
          totalCount={allProblems.length}
        />

        {/* Problem Set Table with Pagination */}
        <ProblemTable
          problems={filteredProblems}
          onResetFilters={handleResetFilters}
        />
      </main>
    </div>
  );
}
