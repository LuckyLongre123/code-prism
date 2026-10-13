'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Sun, Moon, GitFork, Play, Bug, Sparkles } from 'lucide-react';
import { useThemeStore } from '@/lib/store/theme-store';
import { useExecutionStore } from '@/lib/store/execution-store';

const emptySubscribe = () => () => {};

export function Navbar() {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const triggerRun = useExecutionStore((state) => state.triggerRun);
  const runMessage = useExecutionStore((state) => state.runMessage);

  // Safe client hydration detection without setState in effect
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Synchronize Zustand theme store state with <html class="dark|light"> on mount and change
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [theme]);

  // Synchronize across browser tabs via storage events
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'algotrace-theme-store' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.state?.theme) {
            useThemeStore.getState().setTheme(parsed.state.theme);
          }
        } catch {
          // ignore invalid JSON
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <header className="sticky top-0 z-50 h-12 w-full border-b border-border bg-panel/95 backdrop-blur-xs transition-colors duration-200">
      <div className="flex h-full w-full items-center justify-between px-4 sm:px-5">
        {/* Brand Logo & Navigation */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-background text-accent border border-border shadow-2xs">
              <GitFork className="h-3.5 w-3.5 rotate-90" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground select-none">
              Algo<span className="text-accent">Trace</span>
            </span>
          </Link>
        </div>

        {/* Center: Action Buttons (Run & Debug) matching LeetCode Navbar */}
        <div className="flex items-center gap-2">
          {runMessage && (
            <span className="hidden lg:flex items-center gap-1.5 text-xs text-easy animate-in fade-in mr-2">
              <Sparkles className="h-3 w-3" />
              <span>{runMessage}</span>
            </span>
          )}

          <button
            type="button"
            onClick={triggerRun}
            title="Run Code (Ctrl+Enter / ⌘+Enter)"
            className="inline-flex items-center gap-1.5 rounded-md bg-panel-border/80 hover:bg-panel-hover border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-all active:scale-95 shadow-2xs group cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-easy fill-easy group-hover:scale-110 transition-transform" />
            <span>Run</span>
            <kbd className="hidden sm:inline-block rounded bg-background px-1.5 py-0.2 text-[10px] font-mono text-muted border border-border/60">
              Ctrl+↵
            </kbd>
          </button>

          <button
            type="button"
            title="Interactive Visual Debugger (Phase 3 Sandbox Engine)"
            className="inline-flex items-center gap-1.5 rounded-md bg-panel-border/40 hover:bg-panel-hover border border-border px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-all active:scale-95 shadow-2xs cursor-pointer"
          >
            <Bug className="h-3.5 w-3.5 text-medium" />
            <span>Debug</span>
            <span className="rounded bg-background px-1 py-0.2 text-[9px] font-mono text-muted/70 border border-border/40">
              v2
            </span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted transition-colors hover:bg-panel-hover hover:text-foreground shadow-2xs"
          >
            {mounted && theme === 'light' ? (
              <Moon className="h-3.5 w-3.5 text-foreground" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-accent" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
