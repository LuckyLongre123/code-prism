import { describe, it, expect, beforeEach } from "bun:test";
import { safeLocalStorage } from "../safe-storage";

describe("Safe LocalStorage (Tracking Prevention)", () => {
  beforeEach(() => {
    safeLocalStorage.clear();
  });

  it("sets, gets, and removes items normally using in-memory or storage fallback", () => {
    safeLocalStorage.setItem("test_key", "test_value");
    expect(safeLocalStorage.getItem("test_key")).toBe("test_value");

    safeLocalStorage.removeItem("test_key");
    expect(safeLocalStorage.getItem("test_key")).toBeNull();
  });

  it("silently falls back to memory storage when window.localStorage throws SecurityError", () => {
    const originalWindow = (globalThis as any).window;

    // Simulate strict tracking prevention where accessing localStorage throws SecurityError
    (globalThis as any).window = {
      get localStorage() {
        throw new Error("Tracking Prevention blocked access to storage");
      },
    };

    try {
      expect(() => {
        safeLocalStorage.setItem("tracking_test", "persisted_in_memory");
      }).not.toThrow();

      expect(safeLocalStorage.getItem("tracking_test")).toBe(
        "persisted_in_memory",
      );

      expect(() => {
        safeLocalStorage.removeItem("tracking_test");
      }).not.toThrow();

      expect(safeLocalStorage.getItem("tracking_test")).toBeNull();
    } finally {
      if (originalWindow !== undefined) {
        (globalThis as any).window = originalWindow;
      } else {
        delete (globalThis as any).window;
      }
    }
  });
});
