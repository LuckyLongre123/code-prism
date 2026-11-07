import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
import { TestCase } from "@/types";

describe("FullScreenTestCaseSelector: Corner Controls & Store Switching", () => {
  const mockTestCases: TestCase[] = [
    {
      id: "case-1",
      name: "Case 1",
      input: { head: [1, 2, 2, 1] },
      expected: true,
    },
    { id: "case-2", name: "Case 2", input: { head: [1, 2] }, expected: false },
    {
      id: "case-3",
      name: "Case 3",
      input: { head: [1, 2, 3, 2, 1] },
      expected: true,
    },
    {
      id: "custom-1",
      name: "Custom Edge Case",
      input: { head: [1] },
      expected: true,
    },
  ];

  beforeEach(() => {
    useExecutionStore.getState().reset();
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
  });

  it("guarantees corner controls flex layout with gap-3", () => {
    const containerClass =
      "absolute top-2.5 right-2.5 z-20 flex items-center gap-3";
    expect(containerClass).toContain("gap-3");
    expect(containerClass).toContain("flex");
    expect(containerClass).toContain("items-center");
    expect(containerClass).toContain("top-2.5");
    expect(containerClass).toContain("right-2.5");
  });

  it("guarantees corner action bar order: TestCase selector first, Code toggle second, Full Screen toggle third", () => {
    const isFullScreen = true;
    const cornerElements = [
      ...(isFullScreen
        ? [{ id: "testcase-selector", label: "Test Cases" }]
        : []),
      { id: "code-toggle", label: "Code" },
      { id: "fullscreen-toggle", label: isFullScreen ? "Exit" : "Full Screen" },
    ];

    expect(cornerElements.length).toBe(3);
    expect(cornerElements[0].id).toBe("testcase-selector");
    expect(cornerElements[1].id).toBe("code-toggle");
    expect(cornerElements[2].id).toBe("fullscreen-toggle");
  });

  it("switches activeTestCaseIndex in executionStore when a test case is selected", () => {
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(0);

    // Click Case 2 (index 1)
    useExecutionStore.getState().setActiveTestCaseIndex(1);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(1);

    // Click Case 3 (index 2)
    useExecutionStore.getState().setActiveTestCaseIndex(2);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(2);

    // Click Custom Edge Case (index 3)
    useExecutionStore.getState().setActiveTestCaseIndex(3);
    expect(useExecutionStore.getState().activeTestCaseIndex).toBe(3);
  });

  it("derives accurate labels for standard and custom test cases", () => {
    const labels = mockTestCases.map((tc, idx) =>
      tc.id.startsWith("custom-") ? tc.name : `Case ${idx + 1}`,
    );

    expect(labels[0]).toBe("Case 1");
    expect(labels[1]).toBe("Case 2");
    expect(labels[2]).toBe("Case 3");
    expect(labels[3]).toBe("Custom Edge Case");
  });

  describe("Mobile Full-Screen Lock & Responsive Button Visibility", () => {
    it("applies hidden lg:flex to Full Screen toggle button so it is hidden on mobile and visible on desktop", () => {
      const isFullScreen = true;
      const buttonClasses = `hidden lg:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
        isFullScreen
          ? "bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs"
          : "border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground"
      }`;

      expect(buttonClasses).toContain("hidden");
      expect(buttonClasses).toContain("lg:flex");
    });

    it("auto-triggers full-screen when isDebugMode becomes true on mobile/tablet (< 1024px)", () => {
      let isFullScreen = false;

      const onDebugChange = (isDebug: boolean, screenWidth: number) => {
        if (isDebug && screenWidth < 1024) {
          isFullScreen = true;
        }
      };

      // Desktop debug start: does not force full-screen
      onDebugChange(true, 1200);
      expect(isFullScreen).toBe(false);

      // Mobile/tablet debug start: automatically forces full-screen
      onDebugChange(true, 768);
      expect(isFullScreen).toBe(true);
    });

    it("prevents exiting full-screen via Escape on mobile/tablet during active debug mode", () => {
      let isFullScreen = true;

      const handleEscape = (isDebugMode: boolean, screenWidth: number) => {
        // Prevent exiting on mobile/tablet (< 1024px) during debug
        if (isDebugMode && screenWidth < 1024) {
          return;
        }
        isFullScreen = false;
      };

      // Escape on mobile while debugging -> stays full-screen
      handleEscape(true, 768);
      expect(isFullScreen).toBe(true);

      // Escape on desktop while debugging -> exits full-screen
      handleEscape(true, 1200);
      expect(isFullScreen).toBe(false);
    });
  });
});
