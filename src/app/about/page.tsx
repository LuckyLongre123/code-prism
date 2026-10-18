'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar/Navbar';
import {
  GitFork,
  Eye,
  Zap,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  Cpu,
  Brain,
  Layers,
  Terminal,
  Activity,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export default function AboutPage() {
  const comparisons = [
    {
      overloadTitle: 'Blind Pointer Guesswork',
      overloadDesc: 'You write code, get a runtime error, and have no idea where your pointer severed the list or fell off into null.',
      clarityTitle: 'Interactive Real-Time Graph',
      clarityDesc: 'Every node, next reference, and pointer label is visually plotted on a React Flow canvas with automatic layout.',
    },
    {
      overloadTitle: 'Console.log Spam in Terminal',
      overloadDesc: 'Drowning in printed object addresses and circular reference errors that crash your browser dev tools.',
      clarityTitle: 'Time-Travel Frame Snapshots',
      clarityDesc: 'Deterministic step-by-step execution frames allow you to inspect pointer positions at every discrete assignment.',
    },
    {
      overloadTitle: 'Hidden Infinite Cycle Loops',
      overloadDesc: 'Accidentally linking tail to head freezes the execution thread without pinpointing the exact cycle entry point.',
      clarityTitle: 'Curved Cycle Detection Edges',
      clarityDesc: 'Cycles are visually rendered with curved SVG paths, warning badges, and hard step limits inside a Web Worker sandbox.',
    },
    {
      overloadTitle: 'Mental Simulation Fatigue',
      overloadDesc: 'Exhausting your working memory trying to maintain three simultaneous moving pointers in your head.',
      clarityTitle: 'Zero-Cognitive-Drain Debugging',
      clarityDesc: 'Pointers like head, slow, fast, curr, and prev are color-coded and tracked without a single manual print statement.',
    },
  ];

  const pillars = [
    {
      icon: Eye,
      title: 'Visual Memory Projection',
      desc: 'Transforms abstract memory addresses and pointer variables into an intuitive graph layout where node mutations and pointer movements are immediately obvious.',
    },
    {
      icon: Cpu,
      title: 'Web Worker Isolation',
      desc: 'All user code executes safely in an isolated Web Worker sandbox with AST Babel instrumentation and ES6 Proxy trackers, keeping your main thread silky smooth.',
    },
    {
      icon: Activity,
      title: 'Deterministic Snapshots',
      desc: 'Every assignment and loop iteration captures an immutable O(1) state snapshot. Step forward, step back, and debug your algorithms like a video player.',
    },
    {
      icon: Brain,
      title: 'Interview Pattern Mastery',
      desc: 'Curated collection of fundamental Linked List problems — fast & slow pointers, in-place reversal, merge reordering, and cycle entry detection.',
    },
  ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-16">
        {/* 1. ATTENTION (Hook & Headline) */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-semibold text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Psychology of Algorithmic Intuition</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
            Stop Simulating Pointers <br />
            <span className="text-accent">in Your Head.</span>
          </h1>

          <p className="text-sm sm:text-base text-muted leading-relaxed max-w-2xl mx-auto">
            Human working memory can hold only 4 items concurrently. Why exhaust that cognitive capacity
            manually tracking <code className="text-easy font-mono font-semibold">prev</code>,{' '}
            <code className="text-medium font-mono font-semibold">curr</code>, and{' '}
            <code className="text-hard font-mono font-semibold">fast</code> pointers in the dark?
          </p>
        </div>

        {/* 2. INTEREST: Cognitive Overload vs. Visual Clarity */}
        <section className="mt-14 sm:mt-20">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Cognitive Overload <span className="text-muted">vs.</span> Visual Clarity
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Why blind coding platforms drain your energy and how visual execution changes everything.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Left Card: Cognitive Overload */}
            <div className="rounded-xl border border-red-500/20 bg-red-500/[0.03] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-red-500/15 text-red-500">
                <ShieldAlert className="h-5 w-5" />
                <h3 className="text-base font-bold">Traditional Blind Debugging</h3>
              </div>

              <div className="space-y-4">
                {comparisons.map((c, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">{c.overloadTitle}</h4>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">{c.overloadDesc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Visual Clarity */}
            <div className="rounded-xl border border-easy/30 bg-easy/[0.04] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5 pb-2 border-b border-easy/20 text-easy">
                <Zap className="h-5 w-5" />
                <h3 className="text-base font-bold">The AlgoTrace Experience</h3>
              </div>

              <div className="space-y-4">
                {comparisons.map((c, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-4 w-4 text-easy shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">{c.clarityTitle}</h4>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">{c.clarityDesc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. DESIRE: Four Architectural Pillars */}
        <section className="mt-16 sm:mt-24">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Engineered for Deep Conceptual Understanding
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Built on modern Web standards, real AST instrumentation, and deterministic proxy trackers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-panel p-5 sm:p-6 hover:border-accent/40 transition-colors shadow-2xs group"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-background border border-border text-accent mb-4 group-hover:scale-105 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground">{pillar.title}</h3>
                  <p className="text-xs sm:text-sm text-muted mt-1.5 leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. ACTION (CTA) */}
        <section className="mt-16 sm:mt-24 rounded-2xl border border-border bg-panel/70 p-6 sm:p-12 text-center relative overflow-hidden shadow-sm">
          <div className="relative z-10 max-w-xl mx-auto space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent border border-accent/20 mx-auto">
              <GitFork className="h-6 w-6 rotate-90" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Experience Visual Clarity Now
            </h2>

            <p className="text-xs sm:text-sm text-muted">
              Select any problem from our library and watch your pointer manipulations execute with complete transparency.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-easy hover:bg-easy/90 px-5 py-2.5 text-sm font-semibold text-background transition-all active:scale-95 shadow-sm"
              >
                <span>Browse Problem Library</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/workspace/middle-of-the-linked-list"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-panel-border hover:bg-panel-hover border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-all active:scale-95"
              >
                <span>Try Sandbox Demo</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
