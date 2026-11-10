import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Problem Library",
  description:
    "Explore CodePrism interactive DSA visualizer problems by pattern with live graph canvas, pointer tracking, and time-travel debugging.",
  alternates: {
    canonical: "/problems",
  },
  openGraph: {
    title: "Problem Library | CodePrism",
    description:
      "Explore CodePrism interactive DSA visualizer problems by pattern with live graph canvas, pointer tracking, and time-travel debugging.",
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
