"use client";

import { CategoryFilter } from "@/components/dashboard/CategoryFilter";
import { ProblemTable } from "@/components/dashboard/ProblemTable";
import { Navbar } from "@/components/navbar/Navbar";
import { DSA_PILLARS } from "@/lib/constants/dsa-pillars";
import { useProblemStore } from "@/lib/store/problem-store";
import {
    getAllProblems,
    isCatalogProblemReadyToRun,
    isProblemReadyToVisualize,
    matchesProblemSearchQuery,
} from "@/problems/registry";
import { Difficulty } from "@/types";
import { Info } from "lucide-react";
import { useMemo, useState } from "react";

export default function ProblemLibraryPage() {
    const allProblems = useMemo(() => getAllProblems(), []);
    const isSolved = useProblemStore((state) => state.isSolved);

    // Filter States: Progressive Disclosure
    // - readyToVisualizeOnly: Primary toggle. DEFAULT STATE: ON (true).
    // - readyToRunOnly: Secondary toggle (conditionally revealed only when readyToVisualizeOnly is OFF). DEFAULT: ON (true).
    const [readyToVisualizeOnly, setReadyToVisualizeOnly] =
        useState<boolean>(true);
    const [readyToRunOnly, setReadyToRunOnly] = useState<boolean>(true);
    const [selectedPillar, setSelectedPillar] = useState<string>("all");
    const [selectedCategory, setSelectedCategory] = useState<string>("All");
    const [selectedDifficulty, setSelectedDifficulty] = useState<
        "All" | Difficulty
    >("All");
    const [selectedStatus, setSelectedStatus] = useState<
        "All" | "Solved" | "Unsolved"
    >("All");
    const [searchQuery, setSearchQuery] = useState("");

    // Total ready-to-run problems count (isImplemented === true / valid executionConfig + testCases)
    const readyToRunCount = useMemo(
        () => allProblems.filter(isCatalogProblemReadyToRun).length,
        [allProblems],
    );

    // Total ready-to-visualize problems count (isImplemented: true + custom visualizerConfig)
    const readyToVisualizeCount = useMemo(
        () => allProblems.filter(isProblemReadyToVisualize).length,
        [allProblems],
    );

    const handleToggleReadyToVisualize = (enabled: boolean) => {
        setReadyToVisualizeOnly(enabled);
        if (!enabled) {
            // When Ready to Visualize is turned OFF, Ready to Run is revealed with DEFAULT STATE: ON (true)
            setReadyToRunOnly(true);
        }
    };

    const handleToggleReadyToRun = (enabled: boolean) => {
        setReadyToRunOnly(enabled);
    };

    // 1. Pillar counts (reflecting active progressive disclosure scope)
    const pillarCounts = useMemo(() => {
        let baseProblems = allProblems;
        if (readyToVisualizeOnly) {
            baseProblems = baseProblems.filter(isProblemReadyToVisualize);
        } else if (readyToRunOnly) {
            baseProblems = baseProblems.filter(isCatalogProblemReadyToRun);
        }
        const counts: Record<string, number> = { all: baseProblems.length };
        for (const pillar of DSA_PILLARS) {
            if (pillar.id === "all") continue;
            counts[pillar.id] = baseProblems.filter((p) =>
                pillar.categories.includes(p.category),
            ).length;
        }
        return counts;
    }, [allProblems, readyToVisualizeOnly, readyToRunOnly]);

    // 2. Difficulty counts within current pillar / category filter
    const difficultyCounts = useMemo(() => {
        const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar);
        const scopeProblems = allProblems.filter((p) => {
            if (readyToVisualizeOnly) {
                if (!isProblemReadyToVisualize(p)) return false;
            } else if (readyToRunOnly) {
                if (!isCatalogProblemReadyToRun(p)) return false;
            }
            if (selectedPillar !== "all" && currentPillar) {
                if (!currentPillar.categories.includes(p.category)) return false;
            }
            if (selectedCategory !== "All" && p.category !== selectedCategory) {
                return false;
            }
            return true;
        });

        return {
            All: scopeProblems.length,
            Easy: scopeProblems.filter((p) => p.difficulty === "Easy").length,
            Medium: scopeProblems.filter((p) => p.difficulty === "Medium").length,
            Hard: scopeProblems.filter((p) => p.difficulty === "Hard").length,
        };
    }, [
        allProblems,
        readyToVisualizeOnly,
        readyToRunOnly,
        selectedPillar,
        selectedCategory,
    ]);

    // 3. Filtered problems
    const filteredProblems = useMemo(() => {
        const currentPillar = DSA_PILLARS.find((p) => p.id === selectedPillar);

        return allProblems.filter((problem) => {
            // 0. Progressive Disclosure Filter
            if (readyToVisualizeOnly) {
                // When 'Ready to Visualize' is ON: strictly display only problems where visualizerConfig.type exists and is valid
                if (!isProblemReadyToVisualize(problem)) {
                    return false;
                }
            } else if (readyToRunOnly) {
                // When 'Ready to Visualize' is OFF and 'Ready to Run' is ON: display all problems where isImplemented === true
                if (!isCatalogProblemReadyToRun(problem)) {
                    return false;
                }
            }
            // When BOTH toggles are OFF: display the entire catalog of problems, including pending/disabled ones

            // 1. Pillar match
            if (selectedPillar !== "all" && currentPillar) {
                if (!currentPillar.categories.includes(problem.category)) return false;
            }

            // 2. Sub-Category match
            if (selectedCategory !== "All" && problem.category !== selectedCategory) {
                return false;
            }

            // 3. Difficulty match
            if (
                selectedDifficulty !== "All" &&
                problem.difficulty !== selectedDifficulty
            ) {
                return false;
            }

            // 4. Status match
            if (selectedStatus === "Solved" && !isSolved(problem.id)) {
                return false;
            }
            if (selectedStatus === "Unsolved" && isSolved(problem.id)) {
                return false;
            }

            // 5. Search match
            if (!matchesProblemSearchQuery(problem, searchQuery)) {
                return false;
            }

            return true;
        });
    }, [
        allProblems,
        readyToVisualizeOnly,
        readyToRunOnly,
        selectedPillar,
        selectedCategory,
        selectedDifficulty,
        selectedStatus,
        searchQuery,
        isSolved,
    ]);

    const hasActiveFilters =
        !readyToVisualizeOnly ||
        !readyToRunOnly ||
        selectedPillar !== "all" ||
        selectedCategory !== "All" ||
        selectedDifficulty !== "All" ||
        selectedStatus !== "All" ||
        searchQuery.trim() !== "";

    const handleResetFilters = () => {
        setReadyToVisualizeOnly(true);
        setReadyToRunOnly(true);
        setSelectedPillar("all");
        setSelectedCategory("All");
        setSelectedDifficulty("All");
        setSelectedStatus("All");
        setSearchQuery("");
    };

    return (
        <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
            <Navbar />

            <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 sm:px-6 sm:py-5 flex flex-col gap-3 sm:gap-4">
                {/* Header Section */}
                <div className="flex items-center justify-between gap-2">
                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        Problem Catalogue
                    </h1>
                </div>

                {/* Filter Controls (Pillars, Topic, Difficulty, Status, Search, Ready to Run Toggle) */}
                <CategoryFilter
                    selectedPillar={selectedPillar}
                    onSelectPillar={setSelectedPillar}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                    selectedDifficulty={selectedDifficulty}
                    onSelectDifficulty={setSelectedDifficulty}
                    selectedStatus={selectedStatus}
                    onSelectStatus={setSelectedStatus}
                    readyToRunOnly={readyToRunOnly}
                    onToggleReadyToRun={handleToggleReadyToRun}
                    readyToRunCount={readyToRunCount}
                    readyToVisualizeOnly={readyToVisualizeOnly}
                    onToggleReadyToVisualize={handleToggleReadyToVisualize}
                    readyToVisualizeCount={readyToVisualizeCount}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    pillarCounts={pillarCounts}
                    difficultyCounts={difficultyCounts}
                    onResetFilters={handleResetFilters}
                    hasActiveFilters={hasActiveFilters}
                    totalFilteredCount={filteredProblems.length}
                    totalCount={allProblems.length}
                    showTopics={true}
                />

                {/* Informational Alert / Notice Banner */}
                <div className="flex items-start sm:items-center gap-2.5 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200/90 shadow-xs relative z-0">
                    <Info className="h-4 w-4 shrink-0 text-sky-400 mt-0.5 sm:mt-0" />
                    <p className="leading-relaxed">
                        <strong className="font-semibold text-sky-300">Note:</strong> Custom
                        Canvas Visualizers are currently exclusively available for the Fast
                        &amp; Slow Pointers pattern.
                    </p>
                </div>

                {/* Problem Set Table with Pagination */}
                <ProblemTable
                    problems={filteredProblems}
                    onResetFilters={handleResetFilters}
                />
            </main>
        </div>
    );
}