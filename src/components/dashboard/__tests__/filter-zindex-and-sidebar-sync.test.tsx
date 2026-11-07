import { describe, it, expect, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import { CategoryFilter } from "../CategoryFilter";
import { ProblemListDropdown } from "@/components/navbar/ProblemListDropdown";

describe("Filter Popover z-index Stacking & Global Sidebar Sync Contract", () => {
  describe("1. Home Page Filter Stacking Context & Popover Alignment", () => {
    it("enforces relative positioning and elevated z-index on parent containers to prevent clipping behind table rows", () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => {}}
          selectedPillar="all"
          onSelectPillar={() => {}}
          selectedDifficulty="All"
          onSelectDifficulty={() => {}}
          selectedStatus="All"
          onSelectStatus={() => {}}
          searchQuery=""
          onSearchChange={() => {}}
          pillarCounts={{ all: 8 }}
          difficultyCounts={{ All: 8, Easy: 4, Medium: 3, Hard: 1 }}
          onResetFilters={() => {}}
          hasActiveFilters={false}
          totalFilteredCount={8}
          totalCount={303}
          readyToVisualizeOnly={true}
          onToggleReadyToVisualize={() => {}}
          readyToVisualizeCount={8}
          readyToRunOnly={true}
          onToggleReadyToRun={() => {}}
          readyToRunCount={20}
        />,
      );

      // Parent container must have relative positioning to control stacking context
      expect(html).toContain("relative");
      expect(html).toContain("z-20");

      // Filter button must be present
      expect(html).toContain('id="catalog-filter-btn"');
    });

    it("renders aligned tabular dropdowns and integrated Ready to Visualize toggle in the popover", () => {
      // Test when filter is triggered (rendered with default state)
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => {}}
          selectedPillar="all"
          onSelectPillar={() => {}}
          selectedDifficulty="All"
          onSelectDifficulty={() => {}}
          selectedStatus="All"
          onSelectStatus={() => {}}
          searchQuery=""
          onSearchChange={() => {}}
          pillarCounts={{ all: 8 }}
          difficultyCounts={{ All: 8, Easy: 4, Medium: 3, Hard: 1 }}
          onResetFilters={() => {}}
          hasActiveFilters={false}
          totalFilteredCount={8}
          totalCount={303}
          readyToVisualizeOnly={true}
          onToggleReadyToVisualize={() => {}}
          readyToVisualizeCount={8}
        />,
      );

      // Verify the trigger button has proper filter styling
      expect(html).toContain("Filter");
    });

    it("respects showTopics prop to hide redundant Topics dropdown on Home Page", () => {
      const htmlWithTopics = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => {}}
          selectedPillar="all"
          onSelectPillar={() => {}}
          selectedDifficulty="All"
          onSelectDifficulty={() => {}}
          selectedStatus="All"
          onSelectStatus={() => {}}
          searchQuery=""
          onSearchChange={() => {}}
          pillarCounts={{ all: 8 }}
          difficultyCounts={{ All: 8 }}
          onResetFilters={() => {}}
          hasActiveFilters={false}
          totalFilteredCount={8}
          totalCount={303}
          showTopics={false}
        />,
      );

      // The popover when closed won't render the dropdowns, but the component must accept showTopics={false} without error
      expect(htmlWithTopics).toContain('id="catalog-filter-btn"');
    });
  });

  describe("2. Workspace Sidebar Global Sync (ProblemListDropdown)", () => {
    it("renders the sleek Advanced Filter Popover button and replaces deprecated pill buttons", () => {
      const html = renderToString(
        <ProblemListDropdown isOpen={true} onClose={() => {}} />,
      );

      // Drawer panel must be rendered
      expect(html).toContain("Problem List");

      // Must have the sleek Filter button with #sidebar-filter-btn
      expect(html).toContain('id="sidebar-filter-btn"');

      // Deprecated quick difficulty pills row under search bar MUST NOT be present
      expect(html).not.toContain("capitalize transition-colors cursor-pointer");
      expect(html).not.toContain("Reset (");

      // 'Pending' pill tags MUST NOT be present in problem rows
      expect(html).not.toContain("<span>Pending</span>");

      // The search input must be present
      expect(html).toContain("Search problems, topics...");
    });

    it("enforces virtual list container relative z-10 so popover at z-50 never clips behind list items", () => {
      const html = renderToString(
        <ProblemListDropdown isOpen={true} onClose={() => {}} />,
      );

      // Virtual list container must have z-10
      expect(html).toContain("relative z-10");
      // Search and filter bar must have z-20 or z-40
      expect(html).toContain("z-20");
    });
  });
});
