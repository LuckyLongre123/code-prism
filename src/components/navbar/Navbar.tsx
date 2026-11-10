"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { WorkspaceNavbar } from "./WorkspaceNavbar";
import { MainNavbar } from "./MainNavbar";

export { WorkspaceNavbar } from "./WorkspaceNavbar";
export { MainNavbar } from "./MainNavbar";

/**
 * Context-Aware Navbar
 * - On '/workspace/*' routes: Renders WorkspaceNavbar (Logo, Problem List, Run, Debug)
 * - On '/problems' and all other routes: Renders MainNavbar (Floating Glass Pill: Home, Problems, About, Contact, Settings)
 */
export function Navbar() {
  const pathname = usePathname();
  const isWorkspace = Boolean(pathname && /^\/workspace\/[^/]+/.test(pathname));

  if (isWorkspace) {
    return <WorkspaceNavbar />;
  }

  return <MainNavbar />;
}
