"use client";

import React from "react";
import { Frame } from "@/types";
import { useExecutionStore } from "@/lib/store/execution-store";
import { getPointerThemeColor } from "@/lib/graph/frame-layout";
import { Variable, Compass, Layers } from "lucide-react";

export function areFramesVariablesEqual(
  prevFrame: Frame | undefined,
  nextFrame: Frame | undefined,
): boolean {
  if (prevFrame === nextFrame) return true;
  if (!prevFrame || !nextFrame) return false;

  // Compare variables
  const prevVars = prevFrame.variables ?? {};
  const nextVars = nextFrame.variables ?? {};
  const prevVarKeys = Object.keys(prevVars);
  const nextVarKeys = Object.keys(nextVars);

  if (prevVarKeys.length !== nextVarKeys.length) return false;
  for (const key of prevVarKeys) {
    if (prevVars[key] !== nextVars[key]) return false;
  }

  // Compare pointers
  const prevPointers = prevFrame.pointers ?? {};
  const nextPointers = nextFrame.pointers ?? {};
  const prevPtrKeys = Object.keys(prevPointers);
  const nextPtrKeys = Object.keys(nextPointers);

  if (prevPtrKeys.length !== nextPtrKeys.length) return false;
  for (const key of prevPtrKeys) {
    if (prevPointers[key] !== nextPointers[key]) return false;
  }

  return true;
}

interface LocalVariablesPanelProps {
  frame?: Frame;
}

function LocalVariablesPanelInner({
  frame: propFrame,
}: LocalVariablesPanelProps) {
  const storeFrames = useExecutionStore((state) => state.frames);
  const storeStep = useExecutionStore((state) => state.currentStep);

  const frame =
    propFrame ??
    (storeFrames && storeFrames.length > 0
      ? storeFrames[storeStep]
      : undefined);

  const variables = frame?.variables ?? {};
  const pointers = frame?.pointers ?? {};

  const varEntries = Object.entries(variables);
  const pointerEntries = Object.entries(pointers);

  const totalCount = varEntries.length + pointerEntries.length;

  if (totalCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-muted select-none">
        <Variable className="h-6 w-6 text-muted/40 mb-2" />
        <p className="text-xs font-mono">No local variables in current step</p>
        <span className="text-[10px] text-muted/60 mt-1">
          Variables and pointers appear here as execution advances
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-3 overflow-y-auto max-h-full font-mono text-xs select-none">
      {/* Pointers Section */}
      {pointerEntries.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted uppercase tracking-wider">
            <Compass className="h-3 w-3 text-easy" />
            <span>Pointers</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-panel border border-border/60 text-muted">
              {pointerEntries.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {pointerEntries.map(([name, targetId]) => {
              const color = getPointerThemeColor(name);
              return (
                <div
                  key={name}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-border/60 bg-black/20 dark:bg-black/30 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-semibold text-foreground truncate">
                      {name}
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-mono px-1.5 py-0.5 rounded truncate ml-1 shrink-0"
                    style={{
                      color,
                      backgroundColor: `${color}15`,
                      border: `1px solid ${color}30`,
                    }}
                  >
                    {targetId === null
                      ? "null"
                      : targetId.replace(/^node[_-]/, "#")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scalar Variables Section */}
      {varEntries.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted uppercase tracking-wider">
            <Layers className="h-3 w-3 text-medium" />
            <span>Scalars & Values</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-panel border border-border/60 text-muted">
              {varEntries.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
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

              const colorClass =
                valType === "number"
                  ? "text-amber-400 bg-amber-400/10 border-amber-400/20"
                  : valType === "boolean"
                    ? "text-sky-400 bg-sky-400/10 border-sky-400/20"
                    : valType === "string"
                      ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
                      : "text-muted bg-white/5 border-border/60";

              return (
                <div
                  key={name}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-border/60 bg-black/20 dark:bg-black/30 backdrop-blur-sm"
                >
                  <span className="font-semibold text-foreground/90 truncate mr-2">
                    {name}
                  </span>
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded border truncate shrink-0 max-w-[120px] ${colorClass}`}
                    title={valDisplay}
                  >
                    {valDisplay}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export const LocalVariablesPanel = React.memo(
  LocalVariablesPanelInner,
  (prevProps, nextProps) => {
    return areFramesVariablesEqual(prevProps.frame, nextProps.frame);
  },
);
