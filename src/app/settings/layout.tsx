import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Customize your CodePrism DSA visualizer theme, click effects, custom cursor styles, editor behavior, and local browser storage.",
  alternates: {
    canonical: "/settings",
  },
  openGraph: {
    title: "Settings | CodePrism",
    description:
      "Customize your CodePrism DSA visualizer theme, click effects, custom cursor styles, editor behavior, and local browser storage.",
    url: "/settings",
    type: "website",
  },
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

