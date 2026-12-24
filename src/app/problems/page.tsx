"use client";

import { CategoryFilter } from "@/components/dashboard/CategoryFilter";
import { ProblemTable } from "@/components/dashboard/ProblemTable";
import { Navbar } from "@/components/navbar/Navbar";
import {
    DEFAULT_CATALOG_FILTER_STATE,
    ProblemDifficultyFilter,
    ProblemStatusFilter,
    computeDifficultyCounts,
    computePillarCounts,
    filterProblems,
    hasActiveProblemFilters,
    isProblemReady,
    isProblemVisualizable,
} from "@/lib/problems/problem-filters";
import { useProblemStore } from "@/lib/store/problem-store";
import { getAllProblems } from "@/problems/registry";
import { Info } from "lucide-react";
import { useMemo, useState } from "react";

export default function ProblemLibraryPage() {
    const allProblems = useMemo(() => getAllProblems(), []);
    const isSolved = useProblemStore((state) => state.isSolved);

    // Filter States: Progressive Disclosure
    // - readyToVisualizeOnly: Primary toggle. DEFAULT STATE: ON (true).
    // - readyToRunOnly: Secondary toggle (conditionally revealed only when readyToVisualizeOnly is OFF). DEFAULT: ON (true).
    const [readyToVisualizeOnly, setReadyToVisualizeOnly] = useState<boolean>(
        DEFAULT_CATALOG_FILTER_STATE.readyToVisualizeOnly,
    );
    const [readyToRunOnly, setReadyToRunOnly] = useState<boolean>(
        DEFAULT_CATALOG_FILTER_STATE.readyToRunOnly,
    );
    const [selectedPillar, setSelectedPillar] = useState<string>(
        DEFAULT_CATALOG_FILTER_STATE.selectedPillar,
    );
    const [selectedCategory, setSelectedCategory] = useState<string>(
        DEFAULT_CATALOG_FILTER_STATE.selectedCategory,
    );
    const [selectedDifficulty, setSelectedDifficulty] =
        useState<ProblemDifficultyFilter>(
            DEFAULT_CATALOG_FILTER_STATE.selectedDifficulty,
        );
    const [selectedStatus, setSelectedStatus] = useState<ProblemStatusFilter>(
        DEFAULT_CATALOG_FILTER_STATE.selectedStatus,
    );
    const [searchQuery, setSearchQuery] = useState(
        DEFAULT_CATALOG_FILTER_STATE.searchQuery,
    );

    // Total ready-to-run problems count (isImplemented === true / valid executionConfig + testCases)
    const readyToRunCount = useMemo(
        () => allProblems.filter(isProblemReady).length,
        [allProblems],
    );

    // Total ready-to-visualize problems count (isImplemented: true + custom visualizerConfig)
    const readyToVisualizeCount = useMemo(
        () => allProblems.filter(isProblemVisualizable).length,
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
    const pillarCounts = useMemo(
        () =>
            computePillarCounts(allProblems, {
                readyToVisualizeOnly,
                readyToRunOnly,
                restrictToReadyPool: false,
            }),
        [allProblems, readyToVisualizeOnly, readyToRunOnly],
    );

    // 2. Difficulty counts within current pillar / category filter
    const difficultyCounts = useMemo(
        () =>
            computeDifficultyCounts(allProblems, {
                readyToVisualizeOnly,
                readyToRunOnly,
                restrictToReadyPool: false,
                selectedPillar,
                selectedCategory,
            }),
        [
            allProblems,
            readyToVisualizeOnly,
            readyToRunOnly,
            selectedPillar,
            selectedCategory,
        ],
    );

    const filterState = useMemo(
        () => ({
            readyToVisualizeOnly,
            readyToRunOnly,
            selectedPillar,
            selectedCategory,
            selectedDifficulty,
            selectedStatus,
            searchQuery,
        }),
        [
            readyToVisualizeOnly,
            readyToRunOnly,
            selectedPillar,
            selectedCategory,
            selectedDifficulty,
            selectedStatus,
            searchQuery,
        ],
    );

    // 3. Filtered problems
    const filteredProblems = useMemo(
        () =>
            filterProblems(allProblems, filterState, isSolved, {
                restrictToReadyPool: false,
            }),
        [allProblems, filterState, isSolved],
    );

    const hasActiveFilters = hasActiveProblemFilters(filterState);

    const handleResetFilters = () => {
        setReadyToVisualizeOnly(DEFAULT_CATALOG_FILTER_STATE.readyToVisualizeOnly);
        setReadyToRunOnly(DEFAULT_CATALOG_FILTER_STATE.readyToRunOnly);
        setSelectedPillar(DEFAULT_CATALOG_FILTER_STATE.selectedPillar);
        setSelectedCategory(DEFAULT_CATALOG_FILTER_STATE.selectedCategory);
        setSelectedDifficulty(DEFAULT_CATALOG_FILTER_STATE.selectedDifficulty);
        setSelectedStatus(DEFAULT_CATALOG_FILTER_STATE.selectedStatus);
        setSearchQuery(DEFAULT_CATALOG_FILTER_STATE.searchQuery);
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
                <div className="flex items-start sm:items-center gap-2.5 rounded-xl border border-sky-500/30 dark:border-sky-500/25 bg-sky-500/12 dark:bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200/90 shadow-xs relative z-0">
                    <Info className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400 mt-0.5 sm:mt-0" />
                    <p className="leading-relaxed">
                        <strong className="font-semibold text-sky-950 dark:text-sky-300">Note:</strong> Custom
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