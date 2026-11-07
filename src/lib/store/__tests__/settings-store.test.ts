import { describe, it, expect, beforeEach } from "bun:test";
import {
  useSettingsStore,
  DEFAULT_CLICK_EFFECT_COLOR,
  DEFAULT_CLICK_EFFECT_SIZE,
  DEFAULT_CURSOR_STYLE,
  DEFAULT_CURSOR_COLOR,
  PRESET_CLICK_EFFECT_COLORS,
  getCursorCssValue,
} from "@/lib/store/settings-store";
import { safeLocalStorage } from "@/lib/storage/safe-storage";

describe("SettingsStore & Visual Personalization", () => {
  beforeEach(() => {
    safeLocalStorage.clear();
    useSettingsStore.getState().resetVisualPreferences();
  });

  it("initializes with default visual preference and cursor values", () => {
    const state = useSettingsStore.getState();
    expect(state.clickEffectEnabled).toBe(true);
    expect(state.clickEffectColor).toBe(DEFAULT_CLICK_EFFECT_COLOR);
    expect(state.clickEffectSize).toBe(DEFAULT_CLICK_EFFECT_SIZE);
    expect(state.cursorStyle).toBe(DEFAULT_CURSOR_STYLE);
    expect(state.cursorColor).toBe(DEFAULT_CURSOR_COLOR);
    expect(state.customCursorImage).toBeNull();
  });

  it("updates clickEffectColor, clickEffectSize, and clickEffectEnabled", () => {
    const { setClickEffectColor, setClickEffectSize, setClickEffectEnabled } =
      useSettingsStore.getState();

    setClickEffectColor("#3B82F6");
    setClickEffectSize(36);
    setClickEffectEnabled(false);

    const updated = useSettingsStore.getState();
    expect(updated.clickEffectColor).toBe("#3B82F6");
    expect(updated.clickEffectSize).toBe(36);
    expect(updated.clickEffectEnabled).toBe(false);
  });

  it("updates cursor style, color, and custom image upload", () => {
    const { setCursorStyle, setCursorColor, setCustomCursorImage } =
      useSettingsStore.getState();

    setCursorStyle("crosshair");
    setCursorColor("#FFA116");
    setCustomCursorImage(
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    );

    const updated = useSettingsStore.getState();
    expect(updated.cursorStyle).toBe("crosshair");
    expect(updated.cursorColor).toBe("#FFA116");
    expect(updated.customCursorImage).toContain("base64");
  });

  it("generates correct CSS cursor values for all styles", () => {
    const defaultCss = getCursorCssValue("default", "#00B8A3", null);
    expect(defaultCss).toContain("data:image/svg+xml");
    expect(defaultCss).toContain("auto");

    const crosshairCss = getCursorCssValue("crosshair", "#3B82F6", null);
    expect(crosshairCss).toContain("circle");
    expect(crosshairCss).toContain("crosshair");

    const codeCss = getCursorCssValue("code", "#A855F7", null);
    expect(codeCss).toContain("data:image/svg+xml");

    const customData = "data:image/png;base64,custom-test-image";
    const customCss = getCursorCssValue("custom", "#00B8A3", customData);
    expect(customCss).toBe(`url(${customData}), auto`);
  });

  it("resets visual preferences and cursor back to defaults on resetVisualPreferences()", () => {
    const store = useSettingsStore.getState();
    store.setClickEffectColor("#A855F7");
    store.setClickEffectSize(44);
    store.setClickEffectEnabled(false);
    store.setCursorStyle("code");
    store.setCursorColor("#F43F5E");
    store.setCustomCursorImage("data:image/svg+xml,custom");

    expect(useSettingsStore.getState().clickEffectColor).toBe("#A855F7");
    expect(useSettingsStore.getState().cursorStyle).toBe("code");

    store.resetVisualPreferences();

    const resetState = useSettingsStore.getState();
    expect(resetState.clickEffectEnabled).toBe(true);
    expect(resetState.clickEffectColor).toBe(DEFAULT_CLICK_EFFECT_COLOR);
    expect(resetState.clickEffectSize).toBe(DEFAULT_CLICK_EFFECT_SIZE);
    expect(resetState.cursorStyle).toBe(DEFAULT_CURSOR_STYLE);
    expect(resetState.cursorColor).toBe(DEFAULT_CURSOR_COLOR);
    expect(resetState.customCursorImage).toBeNull();
  });

  it("contains expected preset color palette definitions", () => {
    expect(PRESET_CLICK_EFFECT_COLORS.length).toBeGreaterThanOrEqual(6);
    const teal = PRESET_CLICK_EFFECT_COLORS.find((p) => p.hex === "#00B8A3");
    expect(teal).toBeDefined();
    expect(teal?.name).toBe("AlgoTrace Teal");
  });

  it("supports storage wipe in Danger Zone by wiping safeLocalStorage", () => {
    safeLocalStorage.setItem("custom-key", "custom-value");
    expect(safeLocalStorage.getItem("custom-key")).toBe("custom-value");

    safeLocalStorage.clear();
    expect(safeLocalStorage.getItem("custom-key")).toBeNull();
  });
});
