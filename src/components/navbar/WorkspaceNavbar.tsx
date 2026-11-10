"use client";

import React, {
  useEffect,
  useSyncExternalStore,
  useState,
  useMemo,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sun,
  Moon,
  GitFork,
  Play,
  Bug,
  Sparkles,
  List,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Loader2,
  Clock,
  Square,
} from "lucide-react";
import { useThemeStore } from "@/lib/store/theme-store";
import { useExecutionStore, RateLimitError } from "@/lib/store/execution-store";
import { getAllProblems } from "@/problems/registry";
import { ProblemListDropdown } from "./ProblemListDropdown";
import { WorkspaceTimer } from "./WorkspaceTimer";
import { Toast } from "@/components/ui/Toast";

const emptySubscribe = () => () => {};

export function WorkspaceNavbar() {
  const [problemListOpen, setProblemListOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [showWarningToast, setShowWarningToast] = useState<boolean>(false);
  const pathname = usePathname();

  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const triggerRun = useExecutionStore((state) => state.triggerRun);
  const triggerDebug = useExecutionStore((state) => state.triggerDebug);
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const stopDebugging = useExecutionStore((state) => state.stopDebugging);
  const runMessage = useExecutionStore((state) => state.runMessage);
  const isRunning = useExecutionStore((state) => state.isRunning);
  const isExecuting = useExecutionStore((state) => state.isExecuting);
  const isBusy = isRunning || isExecuting;
  const currentCode = useExecutionStore((state) => state.currentCode);

  // Countdown interval when cooldown is active
  const isCooldownActive = cooldown > 0;
  useEffect(() => {
    if (!isCooldownActive) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isCooldownActive]);

  const [cppToastMessage, setCppToastMessage] = useState<string | null>(null);
  const [breakpointToastMessage, setBreakpointToastMessage] = useState<
    string | null
  >(null);

  // Auto-dismiss warning toast after 3.5s
  useEffect(() => {
    if (!showWarningToast) return;
    const timer = setTimeout(() => {
      setShowWarningToast(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, [showWarningToast]);

  // Auto-dismiss C++ notice toast after 4s
  useEffect(() => {
    if (!cppToastMessage) return;
    const timer = setTimeout(() => {
      setCppToastMessage(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [cppToastMessage]);

  // Auto-dismiss Breakpoint notice toast after 4s
  useEffect(() => {
    if (!breakpointToastMessage) return;
    const timer = setTimeout(() => {
      setBreakpointToastMessage(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [breakpointToastMessage]);

  // Listen for rate-limit notifications dispatched by other components (e.g., CodeEditor Ctrl+Enter)
  useEffect(() => {
    const handleRateLimitEvent = (e: Event) => {
      const custom = e as CustomEvent<{ secondsRemaining: number }>;
      const remaining = custom.detail?.secondsRemaining ?? 3;
      setCooldown(remaining);
      setShowWarningToast(true);
    };
    window.addEventListener("codeprism:rate-limit", handleRateLimitEvent);
    return () =>
      window.removeEventListener("codeprism:rate-limit", handleRateLimitEvent);
  }, []);

  // Listen for C++ notice event
  useEffect(() => {
    const handleCppNotice = (e: Event) => {
      const custom = e as CustomEvent<{ message: string }>;
      setCppToastMessage(
        custom.detail?.message ||
          "C++ execution requires WebAssembly and is coming in v2. Editor and auto-save are fully active.",
      );
    };
    window.addEventListener("codeprism:cpp-notice", handleCppNotice);
    return () =>
      window.removeEventListener("codeprism:cpp-notice", handleCppNotice);
  }, []);

  // Listen for Breakpoint notice event
  useEffect(() => {
    const handleBreakpointNotice = (e: Event) => {
      const custom = e as CustomEvent<{ message: string }>;
      setBreakpointToastMessage(
        custom.detail?.message ||
          "Please apply at least one breakpoint to debug this code.",
      );
    };
    window.addEventListener(
      "codeprism:breakpoint-warning",
      handleBreakpointNotice,
    );
    return () =>
      window.removeEventListener(
        "codeprism:breakpoint-warning",
        handleBreakpointNotice,
      );
  }, []);

  // Safe client hydration detection
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Synchronize Zustand theme store state with <html class="dark|light">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.remove("light");
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
    }
  }, [theme]);

  // Synchronize across browser tabs via storage events
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "codeprism-theme-store" && e.newValue) {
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

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Determine current active problem ID from URL pathname
  const currentProblemId = useMemo(() => {
    const match = pathname?.match(/\/workspace\/([^/]+)/);
    return match ? match[1] : undefined;
  }, [pathname]);

  const problems = useMemo(() => getAllProblems(), []);

  // Compute previous and next problem targets for navigation arrows
  const { prevProblem, nextProblem } = useMemo(() => {
    if (!currentProblemId) {
      return {
        prevProblem: problems[problems.length - 1],
        nextProblem: problems[0],
      };
    }
    const idx = problems.findIndex((p) => p.id === currentProblemId);
    if (idx === -1) {
      return {
        prevProblem: problems[problems.length - 1],
        nextProblem: problems[0],
      };
    }
    const prev = idx > 0 ? problems[idx - 1] : problems[problems.length - 1];
    const next = idx < problems.length - 1 ? problems[idx + 1] : problems[0];
    return { prevProblem: prev, nextProblem: next };
  }, [problems, currentProblemId]);

  const handleRunClick = () => {
    if (isBusy || cooldown > 0) return;
    try {
      const activeEditor = useExecutionStore.getState().activeEditor;
      let latestCode = currentCode;
      if (activeEditor) {
        try {
          const val = activeEditor.getValue();
          if (typeof val === "string" && val.length > 0) {
            latestCode = val;
          }
        } catch {}
      }
      if (latestCode !== currentCode) {
        useExecutionStore.getState().setCurrentCode(latestCode);
      }
      useExecutionStore.getState().setEditorFullscreen(false);
      useExecutionStore.getState().setIsFocusMode(false);
      useExecutionStore.getState().setVisualizerFullscreen(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:maximize-bottom-panel"),
        );
      }
      triggerRun();

      // Auto-scroll on small screens (<1024px) to the Test Results bottom panel
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        window.dispatchEvent(new CustomEvent("codeprism:run-mobile"));
        setTimeout(() => {
          const bottomPanel = document.getElementById("mobile-bottom-panel");
          if (bottomPanel) {
            bottomPanel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 50);
      }
    } catch (err: any) {
      if (err instanceof RateLimitError || err?.name === "RateLimitError") {
        const remaining = err.secondsRemaining ?? 3;
        setCooldown(remaining);
        setShowWarningToast(true);
      }
    }
  };

  const handleDebugClick = () => {
    if (isBusy || cooldown > 0) return;

    try {
      const activeEditor = useExecutionStore.getState().activeEditor;
      let latestCode = currentCode;
      if (activeEditor) {
        try {
          const val = activeEditor.getValue();
          if (typeof val === "string" && val.length > 0) {
            latestCode = val;
          }
        } catch {}
      }
      if (latestCode !== currentCode) {
        useExecutionStore.getState().setCurrentCode(latestCode);
      }
      useExecutionStore.getState().setEditorFullscreen(false);
      useExecutionStore.getState().setIsFocusMode(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("codeprism:maximize-bottom-panel"),
        );
      }
      triggerDebug();

      // Auto-scroll on small screens (<1024px) to the Visualizer bottom panel
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        window.dispatchEvent(new CustomEvent("codeprism:run-mobile"));
        setTimeout(() => {
          const bottomPanel = document.getElementById("mobile-bottom-panel");
          if (bottomPanel) {
            bottomPanel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 50);
      }
    } catch (err: any) {
      if (err instanceof RateLimitError || err?.name === "RateLimitError") {
        const remaining = err.secondsRemaining ?? 3;
        setCooldown(remaining);
        setShowWarningToast(true);
      }
    }
  };

  return (
    <header className="fixed sm:sticky top-0 left-0 z-[110] h-12 w-full max-w-full border-b border-border bg-background/95 backdrop-blur transition-colors duration-200">
      <div className="flex h-full w-full items-center justify-between px-2 sm:px-5">
        {/* Left Side: Brand Logo, Divider, Problem List Dropdown & Navigation Arrows */}
        <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
          <Link
            href="/"
            aria-label="CodePrism Home"
            className="group flex items-center gap-1.5 sm:gap-2 transition-opacity hover:opacity-90 shrink-0"
          >
            <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-background text-accent border border-border shadow-2xs">
              <GitFork className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 rotate-90" />
            </div>
            <span className="hidden sm:inline text-sm font-extrabold tracking-tight text-foreground select-none">
              Code<span className="text-accent">Prism</span>
            </span>
          </Link>

          {/* Vertical Divider Line */}
          <div className="h-3.5 sm:h-4 w-[1px] bg-border mx-0.5 sm:mx-1 shrink-0" />

          {/* Problem List Dropdown Trigger */}
          <button
            id="problem-list-toggle-btn"
            type="button"
            onClick={() => setProblemListOpen((prev) => !prev)}
            aria-expanded={problemListOpen}
            aria-label="Problem List"
            className={`inline-flex items-center gap-1.5 sm:gap-1.5 rounded-md px-2 sm:px-2 py-1.5 sm:py-1 text-sm sm:text-sm font-medium transition-all active:scale-95 select-none cursor-pointer shrink-0 ${
              problemListOpen
                ? "bg-panel-hover text-foreground font-semibold"
                : "text-muted hover:text-foreground hover:bg-panel-hover"
            }`}
            title="View Problem List"
          >
            <List className="h-4 w-4 sm:h-4 sm:w-4 text-muted-fg" />
            <span className="hidden sm:inline">Problem List</span>
            <ChevronDown
              className={`h-3 w-3 sm:h-3 sm:w-3 text-muted transition-transform duration-150 ${
                problemListOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Navigation Arrows (< and >) - visible only on sm+ to prevent tight overflow */}
          <div className="hidden sm:flex items-center text-muted shrink-0">
            {prevProblem ? (
              <Link
                href={`/workspace/${prevProblem.id}`}
                aria-label={`Previous Problem: ${prevProblem.title}`}
                title={`Previous Problem: ${prevProblem.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-panel-hover hover:text-foreground transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-label="No previous problem"
                className="flex h-7 w-7 items-center justify-center rounded-md opacity-40 cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            {nextProblem ? (
              <Link
                href={`/workspace/${nextProblem.id}`}
                aria-label={`Next Problem: ${nextProblem.title}`}
                title={`Next Problem: ${nextProblem.title}`}
                className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-panel-hover hover:text-foreground transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-label="No next problem"
                className="flex h-7 w-7 items-center justify-center rounded-md opacity-40 cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Center/Right Action Buttons: Run & Debug placed directly side-by-side on all screens */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {runMessage && (
            <span className="hidden lg:flex items-center gap-1.5 text-xs text-easy animate-in fade-in mr-2">
              <Sparkles className="h-3 w-3" />
              <span>{runMessage}</span>
            </span>
          )}

          {/* Timer / Stopwatch Module (Left of Run Button) */}
          <WorkspaceTimer />

          {/* Run Button */}
          <button
            type="button"
            disabled={isBusy || cooldown > 0}
            onClick={handleRunClick}
            aria-label={
              cooldown > 0
                ? `Wait ${cooldown}s`
                : "Run Code (Ctrl+Enter / ⌘+Enter)"
            }
            title={
              cooldown > 0
                ? `Please wait ${cooldown} seconds`
                : "Run Code (Ctrl+Enter / ⌘+Enter)"
            }
            className={`inline-flex items-center gap-1.5 sm:gap-1.5 rounded-md bg-panel-border/80 hover:bg-panel-hover border border-border px-2.5 sm:px-3 py-1.5 sm:py-1.5 text-xs sm:text-xs font-semibold text-foreground transition-all active:scale-95 shadow-2xs group cursor-pointer ${
              isBusy || cooldown > 0 ? "opacity-75 cursor-not-allowed" : ""
            }`}
          >
            {isBusy ? (
              <>
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin text-emerald-400 mr-1" />
                <span>Running...</span>
              </>
            ) : cooldown > 0 ? (
              <>
                <Clock className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-amber-500 animate-pulse" />
                <span className="text-amber-500 font-medium">
                  Wait {cooldown}s
                </span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-easy fill-easy group-hover:scale-110 transition-transform" />
                <span>Run</span>
                <kbd className="hidden sm:inline-block rounded bg-background px-1.5 py-0.2 text-[10px] font-mono text-muted border border-border/60">
                  Ctrl+↵
                </kbd>
              </>
            )}
          </button>

          {/* Debug Button / Stop Debugging Toggle Button */}
          {isDebugMode ? (
            <button
              id="stop-debugging-btn"
              type="button"
              onClick={stopDebugging}
              aria-label="Stop Debugging and Exit Debug Mode"
              title="Stop Debugging and Exit Debug Mode"
              className="inline-flex items-center gap-1.5 sm:gap-1.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 px-2.5 sm:px-3 py-1.5 sm:py-1.5 text-xs sm:text-xs font-semibold text-rose-400 hover:text-rose-300 transition-all active:scale-95 shadow-2xs group cursor-pointer"
            >
              <Square className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-rose-400 text-rose-400 group-hover:scale-110 transition-transform" />
              <span>Stop Debug</span>
            </button>
          ) : (
            <button
              id="start-debugging-btn"
              type="button"
              disabled={isBusy || cooldown > 0}
              onClick={handleDebugClick}
              aria-label={
                cooldown > 0
                  ? `Wait ${cooldown}s`
                  : "Debug Code (Ctrl+Shift+Enter / ⌘+Shift+Enter)"
              }
              title={
                cooldown > 0
                  ? `Please wait ${cooldown} seconds`
                  : "Debug Code (Ctrl+Shift+Enter / ⌘+Shift+Enter)"
              }
              className={`inline-flex items-center gap-1.5 sm:gap-1.5 rounded-md bg-panel-border/80 hover:bg-panel-hover border border-border px-2.5 sm:px-3 py-1.5 sm:py-1.5 text-xs sm:text-xs font-semibold text-foreground transition-all active:scale-95 shadow-2xs group cursor-pointer ${
                isBusy || cooldown > 0 ? "opacity-75 cursor-not-allowed" : ""
              }`}
            >
              {isBusy && runMessage?.includes("Tracing") ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-medium" />
                  <span>Tracing...</span>
                </>
              ) : (
                <>
                  <Bug className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5 text-medium group-hover:scale-110 transition-transform" />
                  <span>Debug</span>
                  <kbd className="hidden sm:inline-block rounded bg-background px-1.5 py-0.2 text-[10px] font-mono text-muted border border-border/60">
                    Ctrl+⇧+↵
                  </kbd>
                </>
              )}
            </button>
          )}

          {/* Theme Toggle (Visible on all viewports, mobile and desktop) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-border bg-background text-muted transition-all active:scale-95 hover:bg-panel-hover hover:text-foreground shadow-2xs cursor-pointer"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-foreground" />
            ) : (
              <Sun className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-accent" />
            )}
          </button>

          {/* Mobile Settings Menu: Hidden to eliminate mobile redundancy while keeping Theme Toggle visible */}
          <div className="hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="More Settings"
              aria-expanded={mobileMenuOpen}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted transition-all active:scale-95 hover:bg-panel-hover hover:text-foreground shadow-2xs cursor-pointer"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-out Problem List Overlay */}
      <ProblemListDropdown
        isOpen={problemListOpen}
        onClose={() => setProblemListOpen(false)}
        currentProblemId={currentProblemId}
      />

      {/* Warning Toast on Rate Limit */}
      <Toast
        message="Whoa, too fast! Please wait a few seconds."
        isVisible={showWarningToast}
        position="top-center"
        variant="warning"
      />

      {/* C++ Execution Notice Toast */}
      <Toast
        message={cppToastMessage || ""}
        isVisible={!!cppToastMessage}
        position="top-center"
        variant="warning"
      />

      {/* Breakpoint Notice Toast */}
      <Toast
        message={breakpointToastMessage || ""}
        isVisible={!!breakpointToastMessage}
        position="top-center"
        variant="warning"
      />
    </header>
  );
}
