import { describe, it, expect } from "bun:test";
import { isNodeInSafeViewport, ViewportBox } from "../viewport-tracker";

describe("Smart Viewport Boundary Calculations (PLAY-07, D-12)", () => {
  const viewport: ViewportBox = {
    x: 0,
    y: 0,
    width: 800,
    height: 600,
  };

  it("detects when a node is inside the safe viewport region", () => {
    // Center node
    expect(isNodeInSafeViewport({ x: 300, y: 250 }, viewport, 60)).toBe(true);

    // Well within bounds
    expect(isNodeInSafeViewport({ x: 100, y: 100 }, viewport, 60)).toBe(true);
    expect(isNodeInSafeViewport({ x: 600, y: 400 }, viewport, 60)).toBe(true);
  });

  it("detects when a node exits the safe horizontal bounds", () => {
    // Too far left
    expect(isNodeInSafeViewport({ x: 20, y: 250 }, viewport, 60)).toBe(false);

    // Too far right (node width = 64, max bound = 800 - 64 - 60 = 676)
    expect(isNodeInSafeViewport({ x: 700, y: 250 }, viewport, 60)).toBe(false);
  });

  it("detects when a node exits the safe vertical bounds", () => {
    // Too high
    expect(isNodeInSafeViewport({ x: 300, y: 10 }, viewport, 60)).toBe(false);

    // Too low (node height = 48, max bound = 600 - 48 - 60 = 492)
    expect(isNodeInSafeViewport({ x: 300, y: 550 }, viewport, 60)).toBe(false);
  });
});
