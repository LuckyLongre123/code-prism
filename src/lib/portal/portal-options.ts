export const PORTAL_VOTE_OPTIONS = [
  { id: "sliding-window", label: "Sliding Window" },
  { id: "trees-recursion", label: "Trees & Recursion" },
  { id: "graphs-bfs-dfs", label: "Graphs (BFS / DFS)" },
  { id: "structured-roadmaps", label: "Structured Roadmaps" },
] as const;

export type PortalOptionId = (typeof PORTAL_VOTE_OPTIONS)[number]["id"];
export type PortalOptionCounts = Record<PortalOptionId, number>;

export const DEFAULT_PORTAL_OPTION_ID: PortalOptionId = "trees-recursion";

const OPTION_ID_SET = new Set<string>(
  PORTAL_VOTE_OPTIONS.map((option) => option.id),
);

export function isValidPortalOption(value: unknown): value is PortalOptionId {
  return typeof value === "string" && OPTION_ID_SET.has(value);
}

export function createEmptyOptionCounts(): PortalOptionCounts {
  return {
    "sliding-window": 0,
    "trees-recursion": 0,
    "graphs-bfs-dfs": 0,
    "structured-roadmaps": 0,
  };
}

export function getPortalOptionLabel(optionId: PortalOptionId): string {
  return (
    PORTAL_VOTE_OPTIONS.find((item) => item.id === optionId)?.label ?? optionId
  );
}
