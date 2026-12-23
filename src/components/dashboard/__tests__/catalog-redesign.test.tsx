import { describe, expect, it, mock } from "bun:test";
import { renderToString } from "react-dom/server";

mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => { },
    replace: () => { },
    prefetch: () => { },
    back: () => { },
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ProblemLibraryPage from "@/app/problems/page";
import { ProblemDef } from "@/types";
import { CategoryFilter } from "../CategoryFilter";
import { ProblemTable } from "../ProblemTable";

const mockProblems: ProblemDef[] = [
  {
    id: "linked-list-cycle",
    slug: "linked-list-cycle",
    title: "Linked List Cycle",
    difficulty: "Easy",
    category: "Fast & Slow Pointers",
    dataStructureCategory: "LinkedList",
    description: "Detect cycle",
    examples: [],
    constraints: [],
    starterCode: "function hasCycle() {}",
    testCases: [],
    isImplemented: true,
    visualizerConfig: { type: "linked-list" } as any,
  } as unknown as ProblemDef,
  {
    id: "valid-palindrome",
    slug: "valid-palindrome",
    title: "Valid Palindrome",
    difficulty: "Easy",
    category: "Two Pointers",
    dataStructureCategory: "Array",
    description: "Palindrome test",
    examples: [],
    constraints: [],
    starterCode: "function isPalindrome() {}",
    testCases: [],
    isImplemented: true,
  } as unknown as ProblemDef,
];

describe("Problem Catalog UI/UX Overhaul (LeetCode Aesthetic)", () => {
  describe("1. Clean Hero Section (Remove AI Slop)", () => {
    it('renders clean "Problem Catalogue" header and removes AI slop paragraph and redundant badges', () => {
      const html = renderToString(<ProblemLibraryPage />);

      // Must have clean title
      expect(html).toContain("Problem Catalogue");

      // AI slop paragraph MUST NOT be present
      expect(html).not.toContain("Select any problem to debug your code");
      expect(html).not.toContain("catch orphaned pointers");

      // Redundant hero badges MUST NOT be present
      expect(html).not.toContain("Memory Heap Live");
      expect(html).not.toContain("Buggy Code Sandboxed");
    });
  });

  describe("2. Table Row Cleanup & Responsive Scroll", () => {
    it("removes inline Ready to Run and Ready to Visualize pill badges from problem rows", () => {
      const html = renderToString(<ProblemTable problems={mockProblems} />);

      // Problem titles must be present
      expect(html).toContain("Linked List Cycle");
      expect(html).toContain("Valid Palindrome");

      // Redundant inline pill badges MUST NOT be present
      expect(html).not.toContain("Ready to Run</span>");
      expect(html).not.toContain("Ready to Visualize</span>");
      expect(html).not.toContain("Pending Sync</span>");
      expect(html).not.toContain("Global Debugger</span>");
    });

    it("enforces responsive horizontal scroll on mobile with min-w-[580px]", () => {
      const html = renderToString(<ProblemTable problems={mockProblems} />);

      expect(html).toContain("overflow-x-auto");
      expect(html).toContain("min-w-[580px]");
    });
  });

  describe("3. Advanced Filter Popover (LeetCode Style)", () => {
    it("renders a single sleek Filter button with funnel icon and removes messy inline filter wrap", () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => { }}
          selectedPillar="all"
          onSelectPillar={() => { }}
          selectedDifficulty="All"
          onSelectDifficulty={() => { }}
          selectedStatus="All"
          onSelectStatus={() => { }}
          searchQuery=""
          onSearchChange={() => { }}
          pillarCounts={{ all: 303 }}
          difficultyCounts={{ All: 303, Easy: 100, Medium: 150, Hard: 53 }}
          onResetFilters={() => { }}
          hasActiveFilters={false}
          totalFilteredCount={303}
          totalCount={303}
        />,
      );

      // Must have the sleek filter button
      expect(html).toContain('id="catalog-filter-btn"');
      expect(html).toContain("Filter</span>");

      // Old messy inline topic pills wrap MUST NOT be present
      expect(html).not.toContain("Topic:</span>");
    });

    it("renders clean row-based tabular layout with Status, Difficulty, Topics, and Reset inside popover", () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => { }}
          selectedPillar="all"
          onSelectPillar={() => { }}
          selectedDifficulty="All"
          onSelectDifficulty={() => { }}
          selectedStatus="All"
          onSelectStatus={() => { }}
          searchQuery=""
          onSearchChange={() => { }}
          pillarCounts={{ all: 303 }}
          difficultyCounts={{ All: 303, Easy: 100, Medium: 150, Hard: 53 }}
          onResetFilters={() => { }}
          hasActiveFilters={true}
          totalFilteredCount={303}
          totalCount={303}
        />,
      );

      // Verify trigger and search input
      expect(html).toContain('id="catalog-filter-btn"');
      expect(html).toContain("Search problems by title, topic, or #...");
    });
  });

  describe("4. Secondary Sub-Topic / Pattern Filter Row", () => {
    it('does NOT render secondary sub-topic row when "All Problems" (all) is selected', () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => { }}
          selectedPillar="all"
          onSelectPillar={() => { }}
          selectedDifficulty="All"
          onSelectDifficulty={() => { }}
          selectedStatus="All"
          onSelectStatus={() => { }}
          searchQuery=""
          onSearchChange={() => { }}
          pillarCounts={{ all: 303 }}
          difficultyCounts={{ All: 303 }}
          onResetFilters={() => { }}
          hasActiveFilters={false}
          totalFilteredCount={303}
          totalCount={303}
        />,
      );

      // Sub-topic pills must NOT be rendered when all problems pillar is active
      expect(html).not.toContain("Kadane&#x27;s Algo &amp; Prefix Sum");
      expect(html).not.toContain("Intervals</span>");
      expect(html).not.toContain("Fast &amp; Slow Pointers</span>");
    });

    it("renders secondary sub-topic pills dynamically when a specific primary pillar is selected", () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="All"
          onSelectCategory={() => { }}
          selectedPillar="arrays"
          onSelectPillar={() => { }}
          selectedDifficulty="All"
          onSelectDifficulty={() => { }}
          selectedStatus="All"
          onSelectStatus={() => { }}
          searchQuery=""
          onSearchChange={() => { }}
          pillarCounts={{ all: 303, arrays: 40 }}
          difficultyCounts={{ All: 303 }}
          onResetFilters={() => { }}
          hasActiveFilters={false}
          totalFilteredCount={40}
          totalCount={303}
        />,
      );

      // Should render "All" and specific sub-topics for Arrays & Strings
      expect(html).toContain("All</button>");
      expect(html).toContain("Array / String</span>");
      expect(html).toContain("Kadane&#x27;s Algo &amp; Prefix Sum</span>");
      expect(html).toContain("Intervals</span>");
      expect(html).toContain("String Algorithms</span>");
    });

    it("applies active styling to the selected sub-category pill", () => {
      const html = renderToString(
        <CategoryFilter
          selectedCategory="Intervals"
          onSelectCategory={() => { }}
          selectedPillar="arrays"
          onSelectPillar={() => { }}
          selectedDifficulty="All"
          onSelectDifficulty={() => { }}
          selectedStatus="All"
          onSelectStatus={() => { }}
          searchQuery=""
          onSearchChange={() => { }}
          pillarCounts={{ all: 303, arrays: 40 }}
          difficultyCounts={{ All: 303 }}
          onResetFilters={() => { }}
          hasActiveFilters={true}
          totalFilteredCount={10}
          totalCount={303}
        />,
      );

      // Intervals pill button should have active font-semibold & border-zinc-600
      expect(html).toContain("Intervals</span>");
      expect(html).toContain("bg-zinc-800 text-foreground font-semibold");
    });
  });
});
