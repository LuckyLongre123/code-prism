const WORKSPACE_ROUTE_PATTERN = /^\/(workspace|problems)\/([^/?#]+)/;

/**
 * Returns true when the pathname targets an interactive problem workspace
 * (`/workspace/[id]` or `/problems/[slug]`), excluding `/problems` index.
 */
export function isWorkspaceRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return WORKSPACE_ROUTE_PATTERN.test(pathname);
}

/**
 * Extracts the problem slug/id from `/workspace/[id]` or `/problems/[slug]`.
 */
export function extractWorkspaceProblemSlug(
  pathname: string | null | undefined,
): string | undefined {
  if (!pathname) return undefined;
  const match = pathname.match(WORKSPACE_ROUTE_PATTERN);
  return match ? match[2] : undefined;
}

/**
 * Preserves the active route prefix (`/problems` vs `/workspace`) for prev/next links.
 */
export function buildWorkspaceProblemHref(
  problemSlugOrId: string,
  currentPathname?: string | null,
): string {
  if (currentPathname?.startsWith("/problems/")) {
    return `/problems/${problemSlugOrId}`;
  }
  return `/workspace/${problemSlugOrId}`;
}

