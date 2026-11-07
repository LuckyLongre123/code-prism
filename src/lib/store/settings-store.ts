"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "@/lib/storage/safe-storage";

export type CursorStyle = "default" | "crosshair" | "code" | "custom";
export type EditorBehavior = "auto" | "phone" | "desktop";

export interface ColorPreset {
  name: string;
  hex: string;
}

export const DEFAULT_CLICK_EFFECT_COLOR = "#00B8A3";
export const DEFAULT_CLICK_EFFECT_SIZE = 28;

export const DEFAULT_CURSOR_STYLE: CursorStyle = "default";
export const DEFAULT_CURSOR_COLOR = "#00B8A3";

export const PRESET_CLICK_EFFECT_COLORS: ColorPreset[] = [
  { name: "AlgoTrace Teal", hex: "#00B8A3" },
  { name: "Electric Blue", hex: "#3B82F6" },
  { name: "Neon Purple", hex: "#A855F7" },
  { name: "Amber Gold", hex: "#F59E0B" },
  { name: "Crimson Rose", hex: "#F43F5E" },
  { name: "Emerald Green", hex: "#10B981" },
];

export function generateDefaultCursorSvg(color: string): string {
  const encodedColor = encodeURIComponent(color);
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M4.5 3.5v15.2l4.2-4.2 2.5 5.8 2.8-1.2-2.5-5.8h6.2L4.5 3.5z' fill='${encodedColor}' stroke='%23000000' stroke-width='1.5' stroke-linejoin='round'/%3E%3C/svg%3E`;
}

export function generateCrosshairCursorSvg(color: string): string {
  const encodedColor = encodeURIComponent(color);
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none'%3E%3Ccircle cx='12' cy='12' r='2' fill='${encodedColor}'/%3E%3Cpath d='M12 2v6m0 8v6M2 12h6m8 0h6' stroke='${encodedColor}' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E`;
}

export function generateCodeCursorSvg(color: string): string {
  const encodedColor = encodeURIComponent(color);
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M8 6L2 12l6 6M16 6l6 6-6 6' stroke='${encodedColor}' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;
}

export function getCursorCssValue(
  style: CursorStyle,
  color: string,
  customImage: string | null,
): string {
  if (style === "custom" && customImage) {
    return `url(${customImage}), auto`;
  }
  if (style === "crosshair") {
    return `url("${generateCrosshairCursorSvg(color)}") 12 12, crosshair`;
  }
  if (style === "code") {
    return `url("${generateCodeCursorSvg(color)}") 12 12, auto`;
  }
  return `url("${generateDefaultCursorSvg(color)}") 4 3, auto`;
}

export interface SettingsState {
  // Click Animation
  clickEffectEnabled: boolean;
  clickEffectColor: string;
  clickEffectSize: number;
  setClickEffectEnabled: (enabled: boolean) => void;
  setClickEffectColor: (color: string) => void;
  setClickEffectSize: (size: number) => void;

  // Custom Cursor
  cursorStyle: CursorStyle;
  cursorColor: string;
  customCursorImage: string | null;
  setCursorStyle: (style: CursorStyle) => void;
  setCursorColor: (color: string) => void;
  setCustomCursorImage: (dataUrl: string | null) => void;

  // Editor Behavior Mode
  editorBehavior: EditorBehavior;
  setEditorBehavior: (behavior: EditorBehavior) => void;

  resetVisualPreferences: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      clickEffectEnabled: true,
      clickEffectColor: DEFAULT_CLICK_EFFECT_COLOR,
      clickEffectSize: DEFAULT_CLICK_EFFECT_SIZE,
      setClickEffectEnabled: (clickEffectEnabled) =>
        set({ clickEffectEnabled }),
      setClickEffectColor: (clickEffectColor) => set({ clickEffectColor }),
      setClickEffectSize: (clickEffectSize) => set({ clickEffectSize }),

      cursorStyle: DEFAULT_CURSOR_STYLE,
      cursorColor: DEFAULT_CURSOR_COLOR,
      customCursorImage: null,
      setCursorStyle: (cursorStyle) => set({ cursorStyle }),
      setCursorColor: (cursorColor) => set({ cursorColor }),
      setCustomCursorImage: (customCursorImage) => set({ customCursorImage }),

      editorBehavior: "auto",
      setEditorBehavior: (editorBehavior) => set({ editorBehavior }),

      resetVisualPreferences: () =>
        set({
          clickEffectEnabled: true,
          clickEffectColor: DEFAULT_CLICK_EFFECT_COLOR,
          clickEffectSize: DEFAULT_CLICK_EFFECT_SIZE,
          cursorStyle: DEFAULT_CURSOR_STYLE,
          cursorColor: DEFAULT_CURSOR_COLOR,
          customCursorImage: null,
          editorBehavior: "auto",
        }),
    }),
    {
      name: "algotrace-settings-store",
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
);
