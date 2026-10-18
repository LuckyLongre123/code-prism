'use client';

import { CategoryFilter, CategoryFilterType } from '@/components/dashboard/CategoryFilter';
import { ProblemTable } from '@/components/dashboard/ProblemTable';
import { Navbar } from '@/components/navbar/Navbar';
import { getAllProblems } from '@/problems/registry';
import { Category } from '@/types';
import { useMemo, useState } from 'react';

const CATEGORIES: CategoryFilterType[] = [
  'All Problems',
  'Pointer Tracking',
  'Mutation/Reordering',
  'Implicit Linked Lists',
];

export default function ProblemLibraryPage() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterType>('All Problems');
  const [searchQuery, setSearchQuery] = useState('');

  const allProblems = useMemo(() => getAllProblems(), []);

  const filteredProblems = useMemo(() => {
    return allProblems.filter((problem) => {
      // Category match
      const matchesCategory =
        selectedCategory === 'All Problems' || problem.category === (selectedCategory as Category);

      // Search match
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === '' ||
        problem.title.toLowerCase().includes(query) ||
        problem.category.toLowerCase().includes(query) ||
        problem.difficulty.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [allProblems, selectedCategory, searchQuery]);

  const handleResetFilters = () => {
    setSelectedCategory('All Problems');
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-10">
        {/* Header section */}
        <div className="mb-6 flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Linked List Problems
          </h1>
          <p className="text-xs text-muted sm:text-sm">
            Select a problem below to debug and visualize your pointer movements step by step.
          </p>
        </div>

        {/* Filter controls */}
        <div className="mb-6">
          <CategoryFilter
            categories={CATEGORIES}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </div>

        {/* Problem Set Table */}
        <ProblemTable
          problems={filteredProblems}
          onResetFilters={handleResetFilters}
        />
      </main>
    </div>
  );
}
