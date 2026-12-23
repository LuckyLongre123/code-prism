"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { isWorkspaceRoute } from "@/lib/routing/workspace-route";
import { WorkspaceNavbar } from "./WorkspaceNavbar";
import { MainNavbar } from "./MainNavbar";

export { WorkspaceNavbar } from "./WorkspaceNavbar";
export { MainNavbar } from "./MainNavbar";

/**
 * Context-Aware Navbar
 * - On `/workspace/[id]` and `/problems/[slug]` solver routes: Renders WorkspaceNavbar (Problem List, Timer, Run, Debug)
 * - On `/problems` catalogue and all other routes: Renders MainNavbar (Floating Glass Pill: Home, Problems, About, Contact, Settings)
 */
export function Navbar() {
  const pathname = usePathname();

  if (isWorkspaceRoute(pathname)) {
    return <WorkspaceNavbar />;
  }

  return <MainNavbar />;
}
