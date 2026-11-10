import React from "react";

/**
 * Shared floating glassmorphism pill navbar skeleton mirroring `MainNavbar`
 * across small (< 768px), medium (md), and desktop screens without layout shift.
 */
export function FloatingNavbarSkeleton() {
  return (
    <>
      <header
        aria-hidden="true"
        className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between w-[95%] md:w-[92%] max-w-5xl px-4 md:px-6 py-3 rounded-full border border-white/10 bg-black/50 backdrop-blur-xl shadow-2xl animate-pulse motion-reduce:animate-none"
      >
        {/* Left: Logo icon & wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="h-7 w-7 rounded-full bg-white/15 border border-white/10" />
          <div className="h-4 w-20 rounded-md bg-white/15" />
        </div>

        {/* Center nav pills (Desktop >= 768px) */}
        <div className="hidden md:flex items-center gap-1.5">
          <div className="h-8 w-16 rounded-full bg-white/10" />
          <div className="h-8 w-20 rounded-full bg-white/15" />
          <div className="h-8 w-16 rounded-full bg-white/10" />
          <div className="h-8 w-18 rounded-full bg-white/10" />
          <div className="h-8 w-20 rounded-full bg-white/10" />
        </div>

        {/* Right: Theme toggle + Desktop GitHub / Mobile hamburger */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="h-8 w-8 rounded-full bg-white/10" />
          <div className="hidden md:block h-8 w-8 rounded-full bg-white/10" />
          <div className="md:hidden h-9 w-9 rounded-full bg-white/10" />
        </div>
      </header>

      {/* Match MainNavbar spacer to prevent content overlap below fixed floating pill */}
      <div className="h-24 shrink-0" aria-hidden="true" />
    </>
  );
}

/**
 * Shared card section header skeleton matching Settings section cards (`h-8 w-8` badge + title).
 */
function SettingsCardHeaderSkeleton({
  titleWidth = "w-36",
  badgeTone = "bg-accent/15 border-accent/20",
}: {
  titleWidth?: string;
  badgeTone?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 border-b border-border pb-3">
      <div className={`h-8 w-8 rounded-lg border shrink-0 ${badgeTone}`} />
      <div className={`h-4 sm:h-5 rounded bg-border ${titleWidth}`} />
    </div>
  );
}

/**
 * Full-page loading skeleton matching `/about` across mobile, tablet, and desktop layouts.
 */
export function AboutPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading About page"
      className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200"
    >
      <FloatingNavbarSkeleton />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-16 animate-pulse motion-reduce:animate-none">
        {/* 1. Hero / Value Proposition Skeleton */}
        <div className="text-center space-y-4 max-w-3xl mx-auto flex flex-col items-center">
          <div className="space-y-2.5 w-full flex flex-col items-center">
            <div className="h-8 sm:h-11 w-3/4 max-w-md rounded-lg bg-border" />
            <div className="h-8 sm:h-11 w-1/2 max-w-xs rounded-lg bg-accent/25" />
          </div>
          <div className="space-y-2 w-full max-w-2xl flex flex-col items-center pt-1">
            <div className="h-4 w-full rounded bg-border/60" />
            <div className="h-4 w-5/6 rounded bg-border/50" />
          </div>
        </div>

        {/* 2. Side-by-Side Comparison Skeleton */}
        <section className="mt-14 sm:mt-20">
          <div className="mb-8 sm:mb-12 flex flex-col items-center space-y-2">
            <div className="h-6 sm:h-7 w-64 sm:w-80 rounded bg-border" />
            <div className="h-3.5 w-72 sm:w-96 max-w-full rounded bg-border/50" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Comparison Card */}
            <div className="rounded-xl border border-red-500/20 bg-red-500/[0.03] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-red-500/15">
                <div className="h-5 w-5 rounded bg-red-500/25 shrink-0" />
                <div className="h-5 w-44 rounded bg-border" />
              </div>
              <div className="space-y-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="h-4 w-4 rounded-full bg-red-500/25 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 sm:h-4 w-3/4 rounded bg-border" />
                      <div className="h-3 w-full rounded bg-border/50" />
                      <div className="h-3 w-5/6 rounded bg-border/40" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Comparison Card */}
            <div className="rounded-xl border border-easy/30 bg-easy/[0.04] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-easy/20">
                <div className="h-5 w-5 rounded bg-easy/25 shrink-0" />
                <div className="h-5 w-48 rounded bg-border" />
              </div>
              <div className="space-y-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="h-4 w-4 rounded-full bg-easy/25 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 sm:h-4 w-3/4 rounded bg-border" />
                      <div className="h-3 w-full rounded bg-border/50" />
                      <div className="h-3 w-4/5 rounded bg-border/40" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Four Engineering Pillars Skeleton */}
        <section className="mt-16 sm:mt-24">
          <div className="mb-8 sm:mb-12 flex flex-col items-center space-y-2">
            <div className="h-6 sm:h-7 w-72 sm:w-96 max-w-full rounded bg-border" />
            <div className="h-3.5 w-64 sm:w-80 max-w-full rounded bg-border/50" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border bg-panel p-5 sm:p-6 space-y-3"
              >
                <div className="h-10 w-10 rounded-lg bg-background border border-border mb-4" />
                <div className="h-4 sm:h-5 w-44 rounded bg-border" />
                <div className="space-y-1.5 pt-1">
                  <div className="h-3.5 w-full rounded bg-border/50" />
                  <div className="h-3.5 w-5/6 rounded bg-border/40" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. CTA Box Skeleton */}
        <section className="mt-16 sm:mt-24 rounded-2xl border border-border bg-panel/70 p-6 sm:p-12 text-center shadow-sm">
          <div className="max-w-xl mx-auto space-y-4 flex flex-col items-center">
            <div className="h-12 w-12 rounded-full bg-accent/15 border border-accent/20" />
            <div className="h-7 sm:h-8 w-64 sm:w-80 max-w-full rounded-md bg-border" />
            <div className="h-4 w-72 sm:w-96 max-w-full rounded bg-border/50" />
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 w-full sm:w-auto">
              <div className="h-10 w-full sm:w-48 rounded-lg bg-easy/25" />
              <div className="h-10 w-full sm:w-40 rounded-lg bg-panel-border border border-border" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/**
 * Full-page loading skeleton matching `/contact` across mobile, tablet, and desktop layouts.
 */
export function ContactPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading Contact page"
      className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200"
    >
      <FloatingNavbarSkeleton />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-16 animate-pulse motion-reduce:animate-none">
        {/* Header Section Skeleton */}
        <div className="text-center space-y-3 max-w-2xl mx-auto flex flex-col items-center">
          <div className="h-8 sm:h-10 w-48 sm:w-60 rounded-lg bg-border" />
          <div className="h-4 w-72 sm:w-96 max-w-full rounded bg-border/60" />
        </div>

        {/* Content Grid: Form Panel + Quick Channels Sidebar */}
        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Form Panel (2 cols on desktop) */}
          <div className="md:col-span-2 rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-4 sm:space-y-5">
            {/* Name & Email Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="h-3 w-12 rounded bg-border" />
                <div className="h-10 w-full rounded-md border border-border bg-background" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3 w-12 rounded bg-border" />
                <div className="h-10 w-full rounded-md border border-border bg-background" />
              </div>
            </div>

            {/* Topic Pills Row */}
            <div className="space-y-1.5">
              <div className="h-3 w-32 rounded bg-border" />
              <div className="flex flex-wrap gap-2 pt-0.5">
                <div className="h-8 w-28 rounded-lg bg-easy/20 border border-easy/30" />
                <div className="h-8 w-24 rounded-lg bg-background border border-border" />
                <div className="h-8 w-32 rounded-lg bg-background border border-border" />
                <div className="h-8 w-28 rounded-lg bg-background border border-border" />
                <div className="h-8 w-20 rounded-lg bg-background border border-border" />
              </div>
            </div>

            {/* Message Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="h-3 w-16 rounded bg-border" />
                <div className="h-3 w-14 rounded bg-border/60" />
              </div>
              <div className="h-32 w-full rounded-md border border-border bg-background" />
            </div>

            {/* Submit CTA Button */}
            <div className="h-10 w-full rounded-md bg-easy/25" />
          </div>

          {/* Right Channels Sidebar */}
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-panel p-5 space-y-4">
              <div className="h-4 w-28 rounded bg-border" />
              <div className="space-y-3">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-lg border border-border bg-background p-3"
                  >
                    <div className="h-8 w-8 rounded-md bg-panel shrink-0" />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="h-3.5 w-24 rounded bg-border" />
                      <div className="h-3 w-32 rounded bg-border/50" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-accent/[0.04] p-4 space-y-2">
              <div className="h-3.5 w-36 rounded bg-border" />
              <div className="h-3 w-full rounded bg-border/50" />
              <div className="h-3 w-5/6 rounded bg-border/40" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/**
 * Full-page loading skeleton matching `/settings` across mobile, tablet, and desktop layouts.
 */
export function SettingsPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading Settings page"
      className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200"
    >
      <FloatingNavbarSkeleton />

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-6 sm:px-6 sm:py-10 flex flex-col gap-4 sm:gap-6 animate-pulse motion-reduce:animate-none">
        {/* Page Header */}
        <div className="flex flex-col gap-1.5">
          <div className="h-7 sm:h-8 w-28 sm:w-36 rounded-md bg-border" />
          <div className="h-3.5 sm:h-4 w-48 rounded bg-border/60" />
        </div>

        {/* Section 1: Theme Preferences */}
        <section className="rounded-xl border border-border bg-panel p-4 sm:p-6 shadow-xs flex flex-col gap-3.5">
          <SettingsCardHeaderSkeleton titleWidth="w-36" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-10 rounded-lg border border-accent/40 bg-accent/10" />
            <div className="h-10 rounded-lg border border-border bg-background" />
          </div>
        </section>

        {/* Section 2: Click Animations */}
        <section className="rounded-xl border border-border bg-panel p-4 sm:p-6 shadow-xs flex flex-col gap-4">
          <SettingsCardHeaderSkeleton titleWidth="w-32" />
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-background border border-border">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded bg-accent/25 shrink-0" />
              <div className="h-4 w-36 rounded bg-border" />
              <div className="h-5 w-14 rounded-full bg-easy/15" />
            </div>
            <div className="h-6 w-11 rounded-full bg-border shrink-0" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-20 rounded-lg border border-border bg-background p-3 space-y-2">
              <div className="h-3 w-24 rounded bg-border" />
              <div className="flex gap-2">
                {[0, 1, 2, 3, 4].map((dot) => (
                  <div
                    key={dot}
                    className="h-6 w-6 rounded-full bg-border/70"
                  />
                ))}
              </div>
            </div>
            <div className="h-20 rounded-lg border border-border bg-background p-3 space-y-2">
              <div className="h-3 w-28 rounded bg-border" />
              <div className="h-8 w-full rounded-md bg-border/50" />
            </div>
          </div>
        </section>

        {/* Section 3: Custom Cursor */}
        <section className="rounded-xl border border-border bg-panel p-4 sm:p-6 shadow-xs flex flex-col gap-4">
          <SettingsCardHeaderSkeleton
            titleWidth="w-28"
            badgeTone="bg-easy/10 border-easy/20"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-16 rounded-lg border border-border bg-background p-3 flex flex-col items-center justify-center gap-1.5"
              >
                <div className="h-4 w-4 rounded bg-border" />
                <div className="h-3 w-16 rounded bg-border/60" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-9 rounded-lg border border-border bg-background"
              />
            ))}
          </div>
        </section>

        {/* Section 4: Editor Behavior */}
        <section className="rounded-xl border border-border bg-panel p-4 sm:p-6 shadow-xs flex flex-col gap-4">
          <div className="space-y-1.5">
            <div className="h-5 w-36 rounded bg-border" />
            <div className="h-3.5 w-72 max-w-full rounded bg-border/50" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-20 rounded-lg border border-border bg-background/50 p-3.5 space-y-2"
              >
                <div className="h-3.5 w-28 rounded bg-border" />
                <div className="h-3 w-full rounded bg-border/50" />
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Privacy & Storage */}
        <section className="rounded-xl border border-border bg-panel p-4 sm:p-6 shadow-xs flex flex-col gap-3">
          <SettingsCardHeaderSkeleton
            titleWidth="w-36"
            badgeTone="bg-easy/10 border-easy/20"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-16 rounded-lg border border-border bg-background p-3 space-y-1.5"
              >
                <div className="h-3.5 w-24 rounded bg-border" />
                <div className="h-3 w-full rounded bg-border/50" />
              </div>
            ))}
          </div>
        </section>

        {/* Section 6: Clear Local Data */}
        <section className="rounded-xl border border-red-500/30 bg-red-500/5 dark:border-red-500/20 dark:bg-red-950/10 p-4 sm:p-6 shadow-xs flex flex-col gap-3.5">
          <SettingsCardHeaderSkeleton
            titleWidth="w-32"
            badgeTone="bg-red-500/10 border-red-500/20"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-background/80 border border-red-500/20">
            <div className="space-y-1.5">
              <div className="h-3.5 w-24 rounded bg-border" />
              <div className="h-3 w-56 max-w-full rounded bg-border/50" />
            </div>
            <div className="h-9 w-full sm:w-36 rounded-lg bg-red-500/25 shrink-0" />
          </div>
        </section>
      </main>
    </div>
  );
}
