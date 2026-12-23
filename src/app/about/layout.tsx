import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "About CodePrism",
  description:
    "Learn how CodePrism combines an AST-powered Web Worker debugger and interactive graph visualizer to make DSA algorithms crystal clear.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About CodePrism | CodePrism",
    description:
      "Learn how CodePrism combines an AST-powered Web Worker debugger and interactive graph visualizer to make DSA algorithms crystal clear.",
    url: "/about",
    type: "website",
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

