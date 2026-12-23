import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Compass, GitFork, LayoutGrid } from "lucide-react";
import { Navbar } from "@/components/navbar/Navbar";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The requested CodePrism page or algorithm workspace could not be found. Explore our DSA visualizer catalog instead.",
};

const QUICK_DESTINATIONS = [
  {
    label: "Problem Catalogue",
    description: "Browse 300+ DSA problems & interactive tracers",
    href: "/problems",
  },
  {
    label: "Linked List Cycle",
    description: "Fast & Slow pointers cycle detection visualizer",
    href: "/problems/linked-list-cycle",
  },
  {
    label: "Middle of the Linked List",
    description: "Step-by-step two-pointer traversal trace",
    href: "/problems/middle-of-the-linked-list",
  },
  {
    label: "About CodePrism",
    description: "Learn how our AST sandbox & heap tracker work",
    href: "/about",
  },
] as const;

export default function NotFound() {
  return (
    <div className="min-h-screen flex-1 flex flex-col w-full bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 sm:py-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3.5 py-1 text-xs font-mono font-semibold text-accent shadow-2xs">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>404 · Not Found</span>
        </div>

        <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-panel text-accent shadow-sm">
          <GitFork className="h-7 w-7 rotate-90" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Page Not Found
        </h1>

        <p className="mt-2.5 max-w-md text-xs sm:text-sm text-muted leading-relaxed">
          That node pointer led to{" "}
          <code className="font-mono text-accent">null</code>. The page or
          problem workspace you requested doesn&apos;t exist or may have moved.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/problems"
            className="inline-flex items-center gap-2 rounded-lg bg-easy px-4 py-2 text-xs sm:text-sm font-semibold text-background shadow-2xs transition-all hover:bg-easy/90 active:scale-95"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>Browse Problems</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-panel px-4 py-2 text-xs sm:text-sm font-medium text-foreground shadow-2xs transition-colors hover:bg-panel-hover"
          >
            <ArrowLeft className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>Back Home</span>
          </Link>
        </div>

        <section className="mt-10 w-full rounded-xl border border-border bg-panel/75 p-4 sm:p-5 text-left shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-3">
            Popular Destinations
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {QUICK_DESTINATIONS.map((dest) => (
              <li key={dest.href}>
                <Link
                  href={dest.href}
                  className="block rounded-lg border border-border/80 bg-background/60 p-3 transition-colors hover:border-accent/40 hover:bg-panel-hover"
                >
                  <span className="block text-xs sm:text-sm font-semibold text-foreground">
                    {dest.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {dest.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
