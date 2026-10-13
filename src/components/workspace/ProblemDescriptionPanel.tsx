'use client';

import React, { useState } from 'react';
import { ProblemDef } from '@/types';
import { getDifficultyBadge } from '@/components/dashboard/ProblemTable';
import { FileText, BookOpen, History, CheckCircle2, Tag, Layers } from 'lucide-react';

interface ProblemDescriptionPanelProps {
  problem: ProblemDef;
  isSolved?: boolean;
}

type TabKey = 'description' | 'editorial' | 'submissions';

export function ProblemDescriptionPanel({
  problem,
  isSolved = false,
}: ProblemDescriptionPanelProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('description');

  return (
    <div className="flex h-full flex-col bg-panel">
      {/* Panel Top Tab Bar */}
      <div className="flex items-center border-b border-border bg-panel px-3">
        <button
          type="button"
          onClick={() => setActiveTab('description')}
          className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
            activeTab === 'description'
              ? 'border-easy text-foreground font-semibold'
              : 'border-transparent text-muted hover:text-foreground'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Description</span>
        </button>

        <button
          type="button"
          disabled
          className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-xs font-medium text-muted/50"
          title="Editorial walkthroughs coming in v2"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Editorial</span>
          <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] font-normal text-muted">v2</span>
        </button>

        <button
          type="button"
          disabled
          className="flex cursor-not-allowed items-center gap-1.5 border-b-2 border-transparent px-3 py-2.5 text-xs font-medium text-muted/50"
          title="Submission history coming in v2"
        >
          <History className="h-3.5 w-3.5" />
          <span>Submissions</span>
          <span className="rounded bg-panel-border px-1.5 py-0.2 text-[9px] font-normal text-muted">v2</span>
        </button>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-5 text-foreground">
        {activeTab === 'description' && (
          <div className="space-y-6">
            {/* Header: Title & Badges */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  {problem.title}
                </h1>
                {isSolved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-easy">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Solved</span>
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {getDifficultyBadge(problem.difficulty)}
                <span className="inline-flex items-center gap-1 rounded bg-background/80 border border-border px-2 py-0.5 text-xs font-mono text-muted">
                  <Tag className="h-3 w-3" />
                  <span>{problem.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-background/80 border border-border px-2 py-0.5 text-xs font-mono text-muted">
                  <Layers className="h-3 w-3" />
                  <span>{problem.dataStructureCategory}</span>
                </span>
              </div>
            </div>

            {/* Problem Description */}
            <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line space-y-3">
              {problem.description}
            </div>

            {/* Examples Section */}
            {problem.examples && problem.examples.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider text-muted">
                  Examples
                </h2>
                <div className="space-y-3">
                  {problem.examples.map((example, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-border bg-background p-3.5 text-xs font-mono space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-muted">
                        Example {idx + 1}:
                      </div>
                      <div>
                        <span className="font-semibold text-foreground/80">Input: </span>
                        <span className="text-foreground">{example.input}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-foreground/80">Output: </span>
                        <span className="text-foreground">{example.output}</span>
                      </div>
                      {example.explanation && (
                        <div className="text-muted leading-normal pt-1">
                          <span className="font-semibold text-muted-fg">Explanation: </span>
                          <span>{example.explanation}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Constraints Section */}
            {problem.constraints && problem.constraints.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider text-muted">
                  Constraints
                </h2>
                <ul className="list-inside list-disc space-y-1.5 text-xs font-mono text-foreground/85">
                  {problem.constraints.map((constraint, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <code>{constraint}</code>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
