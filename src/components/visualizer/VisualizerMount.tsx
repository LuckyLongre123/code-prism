"use client";

import React from "react";
import { ProblemDef } from "@/types";
import { VisualizerFactory } from "./VisualizerFactory";

interface VisualizerMountProps {
  problem: ProblemDef;
}

/**
 * Generic Visualizer Mounting Abstraction.
 * Decouples the workspace shell from specific data structures (LinkedList, Tree, Graph, DP, etc.).
 * Dynamically mounts the appropriate canvas engine via VisualizerFactory.
 */
export function VisualizerMount({ problem }: VisualizerMountProps) {
  return <VisualizerFactory problem={problem} />;
}
