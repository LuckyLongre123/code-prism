import { describe, it, expect, beforeEach } from 'bun:test';
import {
  useSettingsStore,
  DEFAULT_CLICK_EFFECT_COLOR,
  DEFAULT_CLICK_EFFECT_SIZE,
  PRESET_CLICK_EFFECT_COLORS,
} from '@/lib/store/settings-store';
import { safeLocalStorage } from '@/lib/storage/safe-storage';

describe('SettingsStore & Visual Personalization', () => {
  beforeEach(() => {
    safeLocalStorage.clear();
    useSettingsStore.getState().resetVisualPreferences();
  });

  it('initializes with default visual preference values', () => {
    const state = useSettingsStore.getState();
    expect(state.clickEffectEnabled).toBe(true);
    expect(state.clickEffectColor).toBe(DEFAULT_CLICK_EFFECT_COLOR);
    expect(state.clickEffectSize).toBe(DEFAULT_CLICK_EFFECT_SIZE);
  });

  it('updates clickEffectColor, clickEffectSize, and clickEffectEnabled', () => {
    const { setClickEffectColor, setClickEffectSize, setClickEffectEnabled } =
      useSettingsStore.getState();

    setClickEffectColor('#3B82F6');
    setClickEffectSize(36);
    setClickEffectEnabled(false);

    const updated = useSettingsStore.getState();
    expect(updated.clickEffectColor).toBe('#3B82F6');
    expect(updated.clickEffectSize).toBe(36);
    expect(updated.clickEffectEnabled).toBe(false);
  });

  it('resets visual preferences back to defaults on resetVisualPreferences()', () => {
    const store = useSettingsStore.getState();
    store.setClickEffectColor('#A855F7');
    store.setClickEffectSize(44);
    store.setClickEffectEnabled(false);

    expect(useSettingsStore.getState().clickEffectColor).toBe('#A855F7');

    store.resetVisualPreferences();

    const resetState = useSettingsStore.getState();
    expect(resetState.clickEffectEnabled).toBe(true);
    expect(resetState.clickEffectColor).toBe(DEFAULT_CLICK_EFFECT_COLOR);
    expect(resetState.clickEffectSize).toBe(DEFAULT_CLICK_EFFECT_SIZE);
  });

  it('contains expected preset color palette definitions', () => {
    expect(PRESET_CLICK_EFFECT_COLORS.length).toBeGreaterThanOrEqual(6);
    const teal = PRESET_CLICK_EFFECT_COLORS.find((p) => p.hex === '#00B8A3');
    expect(teal).toBeDefined();
    expect(teal?.name).toBe('AlgoTrace Teal');
  });

  it('supports storage wipe in Danger Zone by wiping safeLocalStorage', () => {
    safeLocalStorage.setItem('custom-key', 'custom-value');
    expect(safeLocalStorage.getItem('custom-key')).toBe('custom-value');

    safeLocalStorage.clear();
    expect(safeLocalStorage.getItem('custom-key')).toBeNull();
  });
});
