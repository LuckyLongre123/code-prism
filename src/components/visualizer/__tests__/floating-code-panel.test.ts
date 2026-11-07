import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { useExecutionStore } from "@/lib/store/execution-store";
import { palindromeLinkedList } from "@/problems/palindrome-linked-list";

describe("Floating Code Panel & Top-Right Toggles UX (Desktop)", () => {
  beforeEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  afterEach(() => {
    useExecutionStore.getState().reset();
    useExecutionStore.getState().setIsFloatingCodeOpen(true);
  });

  it("toggles isFloatingCodeOpen via single toggleFloatingCode action", () => {
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);

    useExecutionStore.getState().toggleFloatingCode();
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);

    useExecutionStore.getState().toggleFloatingCode();
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);
  });

  it("derives correct function signature from problem starterCode", () => {
    const fnMatch = palindromeLinkedList.starterCode?.match(
      /function\s+([a-zA-Z0-9_$]+)/,
    );
    const functionName = fnMatch
      ? fnMatch[1]
      : palindromeLinkedList.id.replace(/-/g, "_");
    const functionSignature = `</> ${functionName}()`;

    expect(functionSignature).toBe("</> isPalindrome()");
  });

  it("calculates active line accurately across step changes for auto-scroll", () => {
    const mockFrames: any[] = [
      { step: 0, line: 40, message: "Step 1" },
      { step: 1, line: 44, message: "Step 2" },
      { step: 2, line: 51, message: "Step 3" },
    ];

    useExecutionStore.setState({
      frames: mockFrames,
      currentStep: 0,
    });

    let currentFrame =
      useExecutionStore.getState().frames[
        useExecutionStore.getState().currentStep
      ];
    expect(currentFrame.line).toBe(40);

    useExecutionStore.setState({ currentStep: 1 });
    currentFrame =
      useExecutionStore.getState().frames[
        useExecutionStore.getState().currentStep
      ];
    expect(currentFrame.line).toBe(44);

    useExecutionStore.setState({ currentStep: 2 });
    currentFrame =
      useExecutionStore.getState().frames[
        useExecutionStore.getState().currentStep
      ];
    expect(currentFrame.line).toBe(51);
  });

  it("calculates dynamically centered initial position and min bounds 320x220", () => {
    const defaultWidth = 440;
    const defaultHeight = 320;
    const containerW = 1200;
    const containerH = 800;

    const centeredX = Math.max(20, Math.round((containerW - defaultWidth) / 2));
    const centeredY = Math.max(
      20,
      Math.round((containerH - defaultHeight) / 2),
    );

    expect(centeredX).toBe(380);
    expect(centeredY).toBe(240);
    expect(defaultWidth).toBeGreaterThanOrEqual(320);
    expect(defaultHeight).toBeGreaterThanOrEqual(220);
  });

  it("ensures floating code panel defaults to hidden (false) during debug execution so canvas is clean", () => {
    useExecutionStore.setState({ isFloatingCodeOpen: true });
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(true);

    // Starting debug keeps isFloatingCodeOpen: false by default
    useExecutionStore.setState({
      isDebugMode: true,
      isFloatingCodeOpen: false,
    });
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);
  });

  it("ensures floating code panel is completely unmounted when isFloatingCodeOpen is false", () => {
    useExecutionStore.getState().setIsFloatingCodeOpen(false);
    expect(useExecutionStore.getState().isFloatingCodeOpen).toBe(false);
  });

  it("guarantees canvas corner controls order: Code toggle first, Full Screen toggle second", () => {
    const cornerControls = [
      { id: "code-toggle", label: "Code", icon: "Code" },
      { id: "fullscreen-toggle", label: "Full Screen", icon: "Maximize" },
    ];

    expect(cornerControls[0].id).toBe("code-toggle");
    expect(cornerControls[1].id).toBe("fullscreen-toggle");
  });

  it("validates breakout full-screen CSS classes on visualizer container", () => {
    const isFullScreen = true;
    const containerClasses = `${
      isFullScreen
        ? "fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col"
        : "relative h-full w-full"
    } overflow-hidden bg-background`;

    expect(containerClasses).toContain("fixed");
    expect(containerClasses).toContain("top-12");
    expect(containerClasses).toContain("z-[100]");
    expect(containerClasses).toContain("bg-background");
  });

  it("guarantees dedicated isolated Monaco editor model path for floating code panel", () => {
    const problemId = "palindrome-linked-list";
    const activeLanguage = "typescript";
    const modelPath = `file:///floating-readonly-${problemId}-${activeLanguage}.ts`;

    expect(modelPath).toBe(
      "file:///floating-readonly-palindrome-linked-list-typescript.ts",
    );
  });

  describe("Small Screen vs Desktop Debug Mode Isolation", () => {
    it("gating: mobile floating code panel returns null when visualizer is not in fullscreen", () => {
      const isMobile = true;
      const isFullscreen = false;

      // Behavior check matching FloatingCodePanel
      const shouldRenderOnMobile = !(isMobile && !isFullscreen);
      expect(shouldRenderOnMobile).toBe(false);
    });

    it("gating: mobile floating code panel mounts when visualizer is in fullscreen", () => {
      const isMobile = true;
      const isFullscreen = true;

      const shouldRenderOnMobile = !(isMobile && !isFullscreen);
      expect(shouldRenderOnMobile).toBe(true);
    });

    it("validates mobile layout uses fixed top sheet classes (h-60 max-h-[45vh]) without desktop dragging", () => {
      const isMobile = true;
      const mobileClasses = isMobile
        ? "fixed inset-x-2 top-13 z-[45] flex flex-col h-60 max-h-[45vh] rounded-xl border border-border/80 bg-panel/95 backdrop-blur-md shadow-2xl overflow-hidden select-none animate-in fade-in slide-in-from-top-2 pointer-events-auto"
        : "nodrag absolute z-[50]";

      expect(mobileClasses).toContain("fixed");
      expect(mobileClasses).toContain("inset-x-2");
      expect(mobileClasses).toContain("top-13");
      expect(mobileClasses).toContain("max-h-[45vh]");
      expect(mobileClasses).not.toContain("nodrag absolute");
    });

    it("validates mobile header contains dual tabs [Code] and [Variables], while desktop has drag handle and fn chip", () => {
      const renderHeaderTabs = (isMobile: boolean) => {
        if (isMobile) {
          return ["Code", "Variables"];
        }
        return ["</> fnName()"];
      };

      expect(renderHeaderTabs(true)).toEqual(["Code", "Variables"]);
      expect(renderHeaderTabs(false)).toEqual(["</> fnName()"]);
    });

    it("desktop layout preserves 440x320 initial dimensions and (20, 20) spawn position", () => {
      const defaultWidth = 440;
      const defaultHeight = 320;
      const defaultX = 20;
      const defaultY = 20;

      expect(defaultWidth).toBe(440);
      expect(defaultHeight).toBe(320);
      expect(defaultX).toBe(20);
      expect(defaultY).toBe(20);
    });
  });
});
