"use client";

import React from "react";
import { ProblemDef } from "@/types";
import { UniversalDebugger } from "./UniversalDebugger";

export interface CodeOnlyVisualizerProps {
  problem: ProblemDef;
}

export function CodeOnlyVisualizer({ problem }: CodeOnlyVisualizerProps) {
  return <UniversalDebugger problem={problem} />;
}
