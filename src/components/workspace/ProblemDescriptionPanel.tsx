"use client";

import { getDifficultyBadge } from "@/components/dashboard/ProblemTable";
import { ProblemDef } from "@/types";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  History,
  Layers,
  Maximize2,
  Minimize2,
  Tag,
  Play,
} from "lucide-react";
import { useState, useEffect } from "react";
import { ProblemDescriptionRenderer } from "./ProblemDescriptionRenderer";
import { VariablesTabContent } from "./VariablesTabContent";
import { useExecutionStore } from "@/lib/store/execution-store";
import { useWorkspacePanels } from "./WorkspacePanelContext";
import { isProblemReadyToRun } from "@/problems/registry";

interface ProblemDescriptionPanelProps {
  problem: ProblemDef;
  isSolved?: boolean;
}

type TabKey = "description" | "variables" | "editorial" | "submissions";

export function ProblemDescriptionPanel({
  problem,
  isSolved = false,
}: ProblemDescriptionPanelProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("description");
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const { isDescriptionMaximized, toggleDescriptionMaximize } =
    useWorkspacePanels();

  // Auto-switch to Variables tab ONLY when debug mode becomes active
  useEffect(() => {
    if (isDebugMode) {
      setActiveTab("variables");
    }
  }, [isDebugMode]);

  return (
    <div className="flex h-full flex-col bg-panel">
      {/* Panel Top Tab Bar */}
      <div className="flex items-center justify-between border-b border-border bg-panel px-2 sm:px-3 overflow-x-auto whitespace-nowrap gap-2">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setActiveTab("description")}
            className={`flex items-center gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium transition-colors ${
              activeTab === "description"
                ? "border-easy-text text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Description</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("variables")}
            className={`flex items-center gap-1.5 border-b-2 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium transition-colors ${
              activeTab === "variables"
                ? "border-easy-text text-foreground font-semibold"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Variables</span>
          </button>

          <button
            type="button"
            disabled
            className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-muted/50"
            title="Editorial walkthroughs coming in v2"
          >
            <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Editorial</span>
            <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] sm:text-[10px] font-normal text-muted">
              v2
            </span>
          </button>

          <button
            type="button"
            disabled
            className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-muted/50"
            title="Submission history coming in v2"
          >
            <History className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Submissions</span>
            <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] sm:text-[10px] font-normal text-muted">
              v2
            </span>
          </button>
        </div>

        {/* Maximize / Restore Description Panel Width */}
        <button
          id="description-maximize-btn"
          type="button"
          onClick={toggleDescriptionMaximize}
          className="rounded p-1.5 sm:p-1 text-muted hover:text-foreground hover:bg-panel-hover transition-all active:scale-95 cursor-pointer shrink-0 ml-auto"
          title={
            isDescriptionMaximized ? "Restore Panel Width" : "Maximize Panel"
          }
          aria-label={
            isDescriptionMaximized ? "Restore Panel Width" : "Maximize Panel"
          }
        >
          {isDescriptionMaximized ? (
            <Minimize2 className="h-4 w-4 sm:h-4 sm:w-4" />
          ) : (
            <Maximize2 className="h-4 w-4 sm:h-4 sm:w-4" />
          )}
        </button>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 text-foreground">
        {activeTab === "description" && (
          <div className="space-y-6">
            {/* Header: Title & Badges */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  {problem.questionNumber ? `${problem.questionNumber}. ` : ""}
                  {problem.title}
                </h1>
                {isSolved && (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-easy-text shrink-0">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>Solved</span>
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {getDifficultyBadge(problem.difficulty)}
                <span className="inline-flex items-center gap-1 rounded bg-background/80 border border-border px-2 py-0.5 text-[13px] font-mono text-muted">
                  <Tag className="h-3.5 w-3.5" />
                  <span>{problem.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-background/80 border border-border px-2 py-0.5 text-[13px] font-mono text-muted">
                  <Layers className="h-3.5 w-3.5" />
                  <span>{problem.dataStructureCategory}</span>
                </span>
                {isProblemReadyToRun(problem) ? (
                  <span
                    className="inline-flex items-center gap-1 rounded bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[12px] font-semibold text-emerald-400 select-none shadow-2xs"
                    title="Ready to Run: Supports Code Execution and Global Debugger"
                  >
                    <Play className="h-2.5 w-2.5 fill-emerald-400" />
                    <span>Ready to Run</span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 rounded bg-panel-border/70 border border-border px-2 py-0.5 text-[12px] font-medium text-muted select-none"
                    title="Pending data sync"
                  >
                    <span>Pending Sync</span>
                  </span>
                )}
              </div>
            </div>

            {/* Problem Description (Rich HTML or Markdown) */}
            <ProblemDescriptionRenderer content={problem.description} />

            {/* Examples Section (Only shown if description does not already contain official examples) */}
            {problem.examples &&
              problem.examples.length > 0 &&
              !Boolean(
                problem.description &&
                (problem.description.includes("Example 1") ||
                  problem.description.includes('class="example"') ||
                  problem.description.includes("<strong>Input:</strong>") ||
                  problem.description.includes("<strong>Input: </strong>")),
              ) && (
                <div className="space-y-4 pt-1">
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted">
                    Examples
                  </h2>
                  <div className="space-y-3 sm:space-y-3.5">
                    {problem.examples.map((example, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border bg-background p-2.5 sm:p-3.5 md:p-4 text-xs sm:text-[13.5px] font-mono space-y-2 shadow-2xs transition-colors hover:border-border/90"
                      >
                        <div className="flex items-center gap-2 font-sans mb-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-diff-text,#2dd4bf)]" />
                          <span className="font-semibold text-foreground text-xs sm:text-sm">
                            Example {idx + 1}:
                          </span>
                        </div>

                        <div className="space-y-1.5 pt-0.5">
                          <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-muted font-sans select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                              Input:
                            </span>
                            <code className="font-mono text-xs sm:text-[13.5px] text-[var(--theme-diff-text)] font-semibold break-all">
                              {example.input}
                            </code>
                          </div>

                          <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-muted font-sans select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                              Output:
                            </span>
                            <code className="font-mono text-xs sm:text-[13.5px] text-[var(--theme-diff-text)] font-semibold break-all">
                              {example.output}
                            </code>
                          </div>

                          {example.explanation && (
                            <div className="flex items-baseline gap-2 pt-1 font-sans text-xs sm:text-[13.5px] text-muted-fg leading-relaxed">
                              <span className="font-semibold text-muted select-none min-w-[4.75rem] sm:min-w-[5.25rem] shrink-0 text-xs sm:text-[13px]">
                                Explanation:
                              </span>
                              <div className="flex-1 ml-1.5 font-sans text-foreground/85">
                                <ProblemDescriptionRenderer
                                  content={example.explanation}
                                  className="text-xs sm:text-[13.5px]"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Constraints Section (Only shown if description does not already contain official constraints) */}
            {problem.constraints &&
              problem.constraints.length > 0 &&
              !Boolean(
                problem.description &&
                (problem.description
                  .toLowerCase()
                  .includes("<strong>constraints:</strong>") ||
                  problem.description
                    .toLowerCase()
                    .includes("<strong>constraints") ||
                  problem.description.includes("Constraints:")),
              ) && (
                <div className="space-y-3 pt-1">
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted">
                    Constraints
                  </h2>
                  <div className="rounded-lg border border-border bg-panel p-2.5 sm:p-3.5 shadow-2xs">
                    <ul className="space-y-2 text-xs sm:text-sm">
                      {problem.constraints.map((constraint, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-foreground/90"
                        >
                          <span className="text-[var(--theme-diff-text)] select-none mt-0.5 font-mono">
                            •
                          </span>
                          <code className="font-mono text-xs sm:text-[13.5px] font-semibold text-[var(--theme-diff-text)] break-all">
                            {constraint}
                          </code>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
          </div>
        )}

        {activeTab === "variables" && <VariablesTabContent />}
      </div>
    </div>
  );
}
