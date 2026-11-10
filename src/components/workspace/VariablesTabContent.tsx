"use client";

import React from "react";
import { Frame } from "@/types";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getPointerThemeColor } from "@/lib/graph/frame-layout";
import {
  Compass,
  Layers,
  Play,
  Crosshair,
  Variable as VariableIcon,
} from "lucide-react";

interface VariablesTabContentProps {
  frame?: Frame;
}

export function VariablesTabContent({
  frame: propFrame,
}: VariablesTabContentProps = {}) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isRunning = useExecutionStore((state) => state.isRunning);
  const triggerRun = useExecutionStore((state) => state.triggerRun);
  const setFocusedNodeId = useExecutionStore((state) => state.setFocusedNodeId);

  const activeFrame =
    propFrame ??
    (isDebugMode && frames && frames.length > 0
      ? frames[currentStep]
      : undefined);

  // Empty state when no execution frames are available
  if (!activeFrame) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center select-none">
        <div className="h-12 w-12 rounded-full bg-panel-border/40 border border-border flex items-center justify-center mb-4 text-muted">
          <VariableIcon className="h-6 w-6 text-muted/60" />
        </div>
        <h2 className="text-sm font-semibold text-foreground mb-1.5">
          No Execution Active
        </h2>
        <p className="text-xs text-muted max-w-[280px] leading-relaxed mb-6">
          Run your solution or start the debugger to inspect variables
          step-by-step.
        </p>
        <button
          type="button"
          onClick={() => triggerRun()}
          disabled={isRunning}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-easy text-black hover:bg-easy/90 active:scale-95 transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Run Code</span>
        </button>
      </div>
    );
  }

  const pointers: Record<string, string | null> = activeFrame.pointers ?? {};
  const variables: Record<string, unknown> = activeFrame.variables ?? {};
  const nodes = activeFrame.nodes ?? {};

  const pointerEntries = Object.entries(pointers);
  const varEntries = Object.entries(variables);

  return (
    <div className="space-y-6 text-foreground font-mono select-none">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-3 border-b border-border text-xs text-muted">
        <span className="flex items-center gap-1.5 font-medium">
          <span>Step {activeFrame.step}</span>
          <span className="text-muted/40">•</span>
          <span>Line {activeFrame.line}</span>
        </span>
        <span className="text-[11px] text-muted/70 italic">
          {activeFrame.message ||
            `${pointerEntries.length + varEntries.length} items`}
        </span>
      </div>

      {/* 1. Active Pointers Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
            <Compass className="h-3.5 w-3.5 text-easy" />
            <span>Active Pointers</span>
            <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-panel-border border border-border text-muted font-normal">
              {pointerEntries.length}
            </span>
          </div>
          <span className="text-[10px] text-muted/60 hidden sm:inline">
            Click to center in visualizer
          </span>
        </div>

        {pointerEntries.length === 0 ? (
          <div className="rounded-lg border border-border/60 bg-black/10 dark:bg-black/20 p-3 text-center text-xs text-muted/70 italic">
            No active pointers in current frame
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {pointerEntries.map(([name, targetId]) => {
              const color = getPointerThemeColor(name);
              const targetNode = targetId ? nodes[targetId] : null;
              const hasTarget = Boolean(targetId && targetNode);

              return (
                <div
                  key={name}
                  onClick={() => {
                    if (typeof targetId === "string") {
                      setFocusedNodeId(targetId);
                    }
                  }}
                  className={`group flex items-center justify-between p-2.5 rounded-lg border border-border/70 bg-black/20 dark:bg-black/30 hover:border-border transition-all ${
                    targetId
                      ? "cursor-pointer hover:bg-black/30 dark:hover:bg-black/40"
                      : "cursor-default opacity-75"
                  }`}
                  title={
                    targetId
                      ? `Click to center camera on ${targetId}`
                      : "Pointer is null"
                  }
                >
                  {/* Left: Badge and Name */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-bold tracking-wider uppercase shrink-0 border"
                      style={{
                        color,
                        backgroundColor: `${color}18`,
                        borderColor: `${color}40`,
                      }}
                    >
                      {name}
                    </span>
                    <span className="text-xs text-muted/80 truncate">
                      points to
                    </span>
                  </div>

                  {/* Right: Target Node Value and Memory ID */}
                  <div className="flex items-center gap-2 shrink-0">
                    {hasTarget && targetNode ? (
                      <>
                        <span className="text-xs font-semibold text-foreground bg-panel px-2 py-0.5 rounded border border-border">
                          {`val: ${targetNode.value}`}
                        </span>
                        <span className="text-[11px] text-muted font-mono">
                          {String(targetId)}
                        </span>
                        <Crosshair className="h-3.5 w-3.5 text-muted/40 group-hover:text-easy transition-colors" />
                      </>
                    ) : (
                      <span className="text-xs font-mono text-muted/60 italic px-2 py-0.5 rounded bg-panel/50 border border-border/40">
                        null
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Primitive Variables Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
            <Layers className="h-3.5 w-3.5 text-medium" />
            <span>Primitive Variables</span>
            <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-panel-border border border-border text-muted font-normal">
              {varEntries.length}
            </span>
          </div>
        </div>

        {varEntries.length === 0 ? (
          <div className="rounded-lg border border-border/60 bg-black/10 dark:bg-black/20 p-3 text-center text-xs text-muted/70 italic">
            No primitive scalar variables in current frame
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {varEntries.map(([name, val]) => {
              const valType = typeof val;
              const valDisplay =
                val === null
                  ? "null"
                  : val === undefined
                    ? "undefined"
                    : typeof val === "object"
                      ? JSON.stringify(val)
                      : String(val);

              const typeBadgeColor =
                valType === "number"
                  ? "text-amber-400 bg-amber-400/10 border-amber-400/30"
                  : valType === "boolean"
                    ? "text-sky-400 bg-sky-400/10 border-sky-400/30"
                    : valType === "string"
                      ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/30"
                      : "text-muted bg-white/5 border-border";

              return (
                <div
                  key={name}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border/70 bg-black/20 dark:bg-black/30"
                >
                  <div className="flex items-center gap-2 min-w-0 mr-2">
                    <span className="text-xs font-medium text-foreground truncate">
                      {name}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded border font-mono ${typeBadgeColor}`}
                    >
                      {valType}
                    </span>
                  </div>
                  <span
                    className="text-xs font-semibold text-foreground/90 font-mono truncate max-w-[140px] text-right"
                    title={valDisplay}
                  >
                    {valDisplay}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
