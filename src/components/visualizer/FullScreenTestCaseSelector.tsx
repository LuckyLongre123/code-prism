"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { useExecutionStore } from "@/lib/store/execution-store";
import { TestCase } from "@/types";

export interface FullScreenTestCaseSelectorProps {
  testCases: TestCase[];
  className?: string;
}

/**
 * FullScreenTestCaseSelector
 * Renders Test Case selection pills (Case 1, Case 2, etc.) in the floating action bar
 * when the visualizer canvas is expanded to true full-screen mode.
 */
export function FullScreenTestCaseSelector({
  testCases,
  className = "",
}: FullScreenTestCaseSelectorProps) {
  const activeCaseIndex = useExecutionStore(
    (state) => state.activeTestCaseIndex,
  );
  const setActiveCaseIndex = useExecutionStore(
    (state) => state.setActiveTestCaseIndex,
  );

  if (!testCases || testCases.length === 0) return null;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {/* Mobile Compact Dropdown (flex sm:hidden) */}
      <div className="flex sm:hidden relative items-center">
        <select
          value={activeCaseIndex}
          onChange={(e) => setActiveCaseIndex(Number(e.target.value))}
          className="h-7 appearance-none rounded-md border border-border/80 bg-panel/90 backdrop-blur pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy shadow-xs"
          aria-label="Select test case"
        >
          {testCases.map((tc, idx) => {
            const label = tc.id.startsWith("custom-")
              ? tc.name
              : `Case ${idx + 1}`;
            return (
              <option
                key={tc.id ?? idx}
                value={idx}
                className="bg-panel text-foreground"
              >
                {label}
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
      </div>

      {/* Desktop / Tablet View (hidden sm:flex) */}
      <div className="hidden sm:flex items-center">
        {testCases.length <= 3 ? (
          <div className="flex items-center gap-0.5 rounded-md border border-border/80 bg-panel/90 backdrop-blur p-0.5 shadow-xs select-none">
            {testCases.map((tc, idx) => {
              const isActive = activeCaseIndex === idx;
              const label = tc.id.startsWith("custom-")
                ? tc.name
                : `Case ${idx + 1}`;
              return (
                <button
                  key={tc.id ?? idx}
                  type="button"
                  onClick={() => setActiveCaseIndex(idx)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-all active:scale-95 cursor-pointer ${
                    isActive
                      ? "bg-easy text-background font-semibold shadow-xs"
                      : "text-muted hover:text-foreground hover:bg-panel"
                  }`}
                  title={`Switch to ${label}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="relative inline-flex items-center">
            <select
              value={activeCaseIndex}
              onChange={(e) => setActiveCaseIndex(Number(e.target.value))}
              className="h-7 appearance-none rounded-md border border-border/80 bg-panel/90 backdrop-blur pl-2 pr-6 text-xs font-mono font-medium text-foreground cursor-pointer focus:outline-none focus:border-easy shadow-xs"
              aria-label="Select test case"
            >
              {testCases.map((tc, idx) => {
                const label = tc.id.startsWith("custom-")
                  ? tc.name
                  : `Case ${idx + 1}`;
                return (
                  <option
                    key={tc.id ?? idx}
                    value={idx}
                    className="bg-panel text-foreground"
                  >
                    {label}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
          </div>
        )}
      </div>
    </div>
  );
}
