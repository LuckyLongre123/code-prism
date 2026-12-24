import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar/Navbar";
import { HeroVideoStage } from "@/components/home/HeroVideoStage";
import { LivePatternsStrip } from "@/components/home/LivePatternsStrip";
import { FeatureShowcase } from "@/components/home/FeatureShowcase";
import { FuturePortalSection } from "@/components/home/FuturePortalSection";
import { ClosingBand } from "@/components/home/ClosingBand";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col w-full bg-background text-foreground">
      <Navbar />

      <main className="flex-1 flex flex-col gap-16 sm:gap-20">
        {/* Screen 1: Tight Above-the-Fold Hero + Real Video Showcase */}
        <section className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4">
          <div className="mx-auto max-w-[880px] space-y-5 sm:space-y-6">
            <div className="space-y-3 text-left sm:text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground leading-[1.1] text-balance break-words min-w-0">
                Time-travel debugging for DSA.
              </h1>

              <p className="text-sm sm:text-base text-muted-fg sm:mx-auto max-w-xl leading-relaxed">
                Run real TypeScript in your browser. Scrub pointers, cycles, and call stacks.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row sm:justify-center items-stretch sm:items-center gap-3">
                <Link
                  href="/workspace/linked-list-cycle"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Try Linked List Cycle
                </Link>
                <Link
                  href="/problems"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-panel px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-panel-hover transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Browse problems
                </Link>
              </div>
            </div>

            <HeroVideoStage />
          </div>
        </section>

        {/* Compact 'Available today' Strip Right Below Hero */}
        <LivePatternsStrip />

        {/* Screen 2: Adaptive Natural-Ratio Editorial Showcase */}
        <FeatureShowcase />

        {/* Screen 3: Future Study Portal Vision + Real Interest Counter */}
        <FuturePortalSection />

        {/* Screen 4: Compact Closing Band */}
        <ClosingBand />
      </main>
    </div>
  );
}
