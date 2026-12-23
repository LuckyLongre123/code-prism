import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Report DSA visualizer bugs, request new algorithm problems, or reach the CodePrism team for platform support and feedback.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "Contact & Support | CodePrism",
    description:
      "Report DSA visualizer bugs, request new algorithm problems, or reach the CodePrism team for platform support and feedback.",
    url: "/contact",
    type: "website",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

