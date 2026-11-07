export interface DsaPillar {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  categories: string[];
}

export const DSA_PILLARS: DsaPillar[] = [
  {
    id: "all",
    label: "All Problems",
    shortLabel: "All",
    icon: "Layers",
    categories: [],
  },
  {
    id: "arrays",
    label: "Arrays & Strings",
    shortLabel: "Arrays",
    icon: "FileCode",
    categories: [
      "Array / String",
      "Kadane's Algo & Prefix Sum",
      "Intervals",
      "String Algorithms",
    ],
  },
  {
    id: "pointers",
    label: "Two Pointers & Window",
    shortLabel: "Pointers",
    icon: "ArrowLeftRight",
    categories: ["Two Pointers", "Fast & Slow Pointers", "Sliding Window"],
  },
  {
    id: "linked-lists",
    label: "Linked Lists",
    shortLabel: "Linked Lists",
    icon: "GitCommit",
    categories: [
      "Linked List",
      "Pointer Tracking",
      "Mutation/Reordering",
      "Implicit Linked Lists",
    ],
  },
  {
    id: "trees",
    label: "Trees & Tries",
    shortLabel: "Trees",
    icon: "GitFork",
    categories: ["Tree Pattern", "Tree Traversal", "Trie"],
  },
  {
    id: "graphs",
    label: "Graphs & Networks",
    shortLabel: "Graphs",
    icon: "Share2",
    categories: ["Graphs", "Graph Search", "Union-Find (DSU)"],
  },
  {
    id: "dp",
    label: "Dynamic Programming",
    shortLabel: "DP",
    icon: "Cpu",
    categories: ["Dynamic Programming", "Greedy"],
  },
  {
    id: "search-heap",
    label: "Binary Search & Heap",
    shortLabel: "Search / Heap",
    icon: "Binary",
    categories: ["Binary Search", "Heap / Priority Queue"],
  },
  {
    id: "backtracking",
    label: "Backtracking & Recursion",
    shortLabel: "Backtracking",
    icon: "Undo2",
    categories: ["Recursion & Backtracking", "Backtracking (Extended)"],
  },
  {
    id: "data-structures",
    label: "Stacks, Maps & Bitwise",
    shortLabel: "Stacks & Maps",
    icon: "Boxes",
    categories: [
      "Stack",
      "Hash Maps",
      "Bit Manipulation",
      "Segment Tree / Fenwick Tree",
    ],
  },
];

/**
 * Finds the parent pillar ID for a given category name.
 */
export function getPillarForCategory(category: string): string {
  for (const pillar of DSA_PILLARS) {
    if (pillar.categories.includes(category)) {
      return pillar.id;
    }
  }
  return "all";
}
