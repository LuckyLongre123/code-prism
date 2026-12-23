export interface SafeErrorDetails {
  message: string | null;
  digest: string | null;
}

/**
 * Safely extracts user-facing message and optional Next.js server digest from
 * an unknown boundary error without assuming an Error instance.
 */
export function getSafeErrorDetails(error: unknown): SafeErrorDetails {
  if (error instanceof Error) {
    const withDigest = error as Error & { digest?: unknown };
    return {
      message: error.message || null,
      digest: typeof withDigest.digest === "string" ? withDigest.digest : null,
    };
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return { message: error.trim(), digest: null };
  }
  return { message: null, digest: null };
}
