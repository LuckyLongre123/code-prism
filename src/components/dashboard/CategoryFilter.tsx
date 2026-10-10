'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { Category } from '@/types';

export type CategoryFilterType = 'All Problems' | Category;

interface CategoryFilterProps {
  categories: CategoryFilterType[];
  selectedCategory: CategoryFilterType;
  onSelectCategory: (category: CategoryFilterType) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
}: CategoryFilterProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'border border-[var(--card-border)] bg-[var(--card)] text-[var(--muted)] hover:bg-slate-800/40 hover:text-[var(--foreground)]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative w-full sm:w-72">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[var(--muted)]">
          <Search className="h-4 w-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search linked list problems..."
          className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--card)] py-1.5 pl-9 pr-8 text-xs text-[var(--foreground)] placeholder-[var(--muted)] transition-all focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[var(--muted)] hover:text-[var(--foreground)]"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
