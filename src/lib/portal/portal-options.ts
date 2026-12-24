export const PORTAL_OPTION_LABELS = {
  "sliding-window": "Sliding Window",
  "trees-recursion": "Trees & Recursion",
  "graphs-bfs-dfs": "Graphs (BFS / DFS)",
  "structured-roadmaps": "Structured Roadmaps",
} as const;

export type PortalOptionId = keyof typeof PORTAL_OPTION_LABELS;
export type PortalOptionCounts = Record<PortalOptionId, number>;

export const PORTAL_VOTE_OPTIONS = (
  Object.entries(PORTAL_OPTION_LABELS) as Array<[PortalOptionId, string]>
).map(([id, label]) => ({ id, label }));

export const DEFAULT_PORTAL_OPTION_ID: PortalOptionId = "trees-recursion";

const OPTION_ID_SET = new Set<string>(Object.keys(PORTAL_OPTION_LABELS));

export function isValidPortalOption(value: unknown): value is PortalOptionId {
  return typeof value === "string" && OPTION_ID_SET.has(value);
}

export function normalizePortalOption(value: unknown): PortalOptionId {
  if (isValidPortalOption(value)) {
    return value;
  }
  return DEFAULT_PORTAL_OPTION_ID;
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
  return PORTAL_OPTION_LABELS[normalizePortalOption(optionId)];
}
