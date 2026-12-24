import React, { Suspense } from "react";
import { Navbar } from "@/components/navbar/Navbar";
import { ContactContent } from "@/components/contact/ContactContent";

function ContactFallback() {
  return (
    <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-2 rounded-xl border border-border bg-panel p-5 sm:p-7 h-96" />
      <div className="rounded-xl border border-border bg-panel p-5 h-60" />
    </div>
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col w-full bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 lg:px-8 sm:py-12">
        <div className="max-w-2xl space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground break-words min-w-0">
            Get in touch
          </h1>
          <p className="text-sm sm:text-base text-muted-fg leading-relaxed">
            Found a bug, have a visualizer request, or want to share beta
            feedback? Send us a note directly.
          </p>
        </div>

        <Suspense fallback={<ContactFallback />}>
          <ContactContent />
        </Suspense>
      </main>
    </div>
  );
}
