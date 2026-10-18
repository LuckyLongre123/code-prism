'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeLocalStorage } from '@/lib/storage/safe-storage';

export interface SettingsState {
  clickEffectEnabled: boolean;
  clickEffectColor: string;
  clickEffectSize: number;
  setClickEffectEnabled: (enabled: boolean) => void;
  setClickEffectColor: (color: string) => void;
  setClickEffectSize: (size: number) => void;
  resetVisualPreferences: () => void;
}

export const DEFAULT_CLICK_EFFECT_COLOR = '#00B8A3';
export const DEFAULT_CLICK_EFFECT_SIZE = 28;

export interface ColorPreset {
  name: string;
  hex: string;
}

export const PRESET_CLICK_EFFECT_COLORS: ColorPreset[] = [
  { name: 'AlgoTrace Teal', hex: '#00B8A3' },
  { name: 'Electric Blue', hex: '#3B82F6' },
  { name: 'Neon Purple', hex: '#A855F7' },
  { name: 'Amber Gold', hex: '#F59E0B' },
  { name: 'Crimson Rose', hex: '#F43F5E' },
  { name: 'Emerald Green', hex: '#10B981' },
];

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      clickEffectEnabled: true,
      clickEffectColor: DEFAULT_CLICK_EFFECT_COLOR,
      clickEffectSize: DEFAULT_CLICK_EFFECT_SIZE,
      setClickEffectEnabled: (clickEffectEnabled) => set({ clickEffectEnabled }),
      setClickEffectColor: (clickEffectColor) => set({ clickEffectColor }),
      setClickEffectSize: (clickEffectSize) => set({ clickEffectSize }),
      resetVisualPreferences: () =>
        set({
          clickEffectEnabled: true,
          clickEffectColor: DEFAULT_CLICK_EFFECT_COLOR,
          clickEffectSize: DEFAULT_CLICK_EFFECT_SIZE,
        }),
    }),
    {
      name: 'algotrace-settings-store',
      storage: createJSONStorage(() => safeLocalStorage),
    }
  )
);
