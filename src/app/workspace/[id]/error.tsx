'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw, ArrowLeft, Bug } from 'lucide-react';
import { Navbar } from '@/components/navbar/Navbar';

interface WorkspaceErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function WorkspaceError({ error, reset }: WorkspaceErrorProps) {
  useEffect(() => {
    // Log error to console for debugging
    console.error('[AlgoTrace Workspace Error Boundary]:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        {/* Error Icon Badge */}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-hard/10 text-hard ring-1 ring-hard/25 shadow-sm">
          <AlertTriangle className="h-7 w-7" />
        </div>

        {/* Error Header */}
        <h1 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Workspace Error
        </h1>
        <p className="mt-2 text-xs text-muted sm:text-sm max-w-md">
          An unexpected error occurred while loading this problem workspace. The visualizer and editor instances have been safely contained.
        </p>

        {/* Error Details Card */}
        {error?.message && (
          <div className="mt-5 w-full rounded-lg border border-border bg-panel p-3.5 text-left font-mono text-xs text-muted shadow-2xs overflow-x-auto">
            <div className="flex items-center gap-1.5 text-hard font-semibold mb-1">
              <Bug className="h-3.5 w-3.5" />
              <span>Details:</span>
            </div>
            <p className="text-foreground/90 break-words">{error.message}</p>
            {error.digest && (
              <p className="mt-1 text-[10px] text-muted/60">Digest: {error.digest}</p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-md bg-easy/15 border border-easy/30 hover:bg-easy/25 px-4 py-2 text-xs font-semibold text-easy transition-all active:scale-95 shadow-2xs cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md bg-panel border border-border hover:bg-panel-hover px-4 py-2 text-xs font-medium text-foreground transition-colors shadow-2xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-muted" />
            <span>Return to Problems</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
