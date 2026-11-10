import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Problem Library",
  description:
    "Browse interactive Data Structures & Algorithms coding problems organized by interview patterns with live visualization and time-travel debugging.",
  alternates: {
    canonical: "/problems",
  },
  openGraph: {
    title: "Problem Library | CodePrism",
    description:
      "Browse interactive Data Structures & Algorithms coding problems with live graph visualization and step-by-step time-travel debugging.",
    url: "/problems",
    type: "website",
  },
};

export default function ProblemsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
