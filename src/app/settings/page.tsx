'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar/Navbar';
import {
  useSettingsStore,
  PRESET_CLICK_EFFECT_COLORS,
  DEFAULT_CLICK_EFFECT_COLOR,
  DEFAULT_CLICK_EFFECT_SIZE,
} from '@/lib/store/settings-store';
import { safeLocalStorage } from '@/lib/storage/safe-storage';
import {
  Settings,
  Sliders,
  Palette,
  MousePointerClick,
  Sparkles,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Check,
  ShieldAlert,
  X,
  HardDrive,
  RefreshCw,
  Eye,
  Lock,
} from 'lucide-react';

export default function SettingsPage() {
  const {
    clickEffectEnabled,
    clickEffectColor,
    clickEffectSize,
    setClickEffectEnabled,
    setClickEffectColor,
    setClickEffectSize,
    resetVisualPreferences,
  } = useSettingsStore();

  const [isDangerModalOpen, setIsDangerModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [isClearing, setIsClearing] = useState(false);
  const [customHex, setCustomHex] = useState(clickEffectColor);

  // Sync customHex when store changes (e.g. preset clicked or reset)
  React.useEffect(() => {
    setCustomHex(clickEffectColor);
  }, [clickEffectColor]);

  const handleCustomHexChange = (value: string) => {
    setCustomHex(value);
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      setClickEffectColor(value);
    }
  };

  const handleWipeData = () => {
    setIsClearing(true);
    try {
      // 1. Wipe custom safe storage (in-memory map & localStorage)
      safeLocalStorage.clear();

      // 2. Direct browser localStorage wipe
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }

      // 3. Clear sessionStorage if any
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.clear();
      }
    } catch (err) {
      console.error('Failed to clear storage:', err);
    }

    // Force complete window reload to reset all in-memory Zustand stores
    setTimeout(() => {
      window.location.reload();
    }, 250);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-14 space-y-8">
        {/* Page Header */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-semibold text-accent">
            <Sliders className="h-3.5 w-3.5" />
            <span>Preferences & Data Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Personalization & Settings
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl leading-relaxed">
            Customize your real-time visual feedback, configure cursor interactions, and manage your local browser storage state with zero server tracking.
          </p>
        </div>

        {/* Section 1: Visual Preferences */}
        <section className="rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent border border-accent/20">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Visual Preferences</h2>
              <p className="text-xs sm:text-sm text-muted">
                Tune the interactive pointer ripple feedback across all buttons and canvases.
              </p>
            </div>
          </div>

          {/* Toggle Click Effect */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-background border border-border">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MousePointerClick className="h-4 w-4 text-accent" />
                <span className="text-sm font-semibold text-foreground">Global Click Ripple Effect</span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    clickEffectEnabled
                      ? 'bg-easy/10 text-easy border border-easy/20'
                      : 'bg-muted/10 text-muted border border-border'
                  }`}
                >
                  {clickEffectEnabled ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-muted max-w-md">
                Spawns a vibrant, hardware-accelerated SVG burst at pointer coordinates on click or tap.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setClickEffectEnabled(!clickEffectEnabled)}
              aria-label={clickEffectEnabled ? 'Disable click effect' : 'Enable click effect'}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                clickEffectEnabled ? 'bg-accent' : 'bg-border'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  clickEffectEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Color Customization */}
          <div className={`space-y-4 transition-opacity duration-200 ${clickEffectEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <label className="text-xs sm:text-sm font-semibold text-foreground block">
              Ripple Accent Color
            </label>

            {/* Color Swatches */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {PRESET_CLICK_EFFECT_COLORS.map((preset) => {
                const isSelected = clickEffectColor.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setClickEffectColor(preset.hex);
                      setCustomHex(preset.hex);
                    }}
                    className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-accent bg-accent/5 ring-1 ring-accent'
                        : 'border-border bg-background hover:bg-panel-hover'
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full shrink-0 shadow-xs flex items-center justify-center text-white"
                      style={{ backgroundColor: preset.hex }}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className="text-xs font-medium text-foreground truncate">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Color Input */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 shadow-2xs">
                <input
                  type="color"
                  value={clickEffectColor}
                  onChange={(e) => {
                    setClickEffectColor(e.target.value);
                    setCustomHex(e.target.value);
                  }}
                  className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
                  aria-label="Pick custom click effect color"
                />
                <span className="text-xs text-muted font-mono">Hex</span>
                <input
                  type="text"
                  value={customHex}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  placeholder="#00B8A3"
                  maxLength={7}
                  className="w-20 text-xs font-mono font-medium text-foreground bg-transparent border-none outline-hidden focus:ring-0"
                />
              </div>
              <span className="text-xs text-muted">
                Choose any custom hex code to personalize your visual click highlights.
              </span>
            </div>
          </div>

          {/* Size Slider */}
          <div className={`space-y-3 transition-opacity duration-200 ${clickEffectEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center justify-between">
              <label htmlFor="effect-size-slider" className="text-xs sm:text-sm font-semibold text-foreground">
                Ripple Burst Radius
              </label>
              <span className="rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-mono font-bold text-accent">
                {clickEffectSize}px
              </span>
            </div>

            <input
              id="effect-size-slider"
              type="range"
              min="16"
              max="48"
              step="2"
              value={clickEffectSize}
              onChange={(e) => setClickEffectSize(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />

            <div className="flex justify-between text-[11px] text-muted">
              <span>16px (Subtle)</span>
              <span>28px (Standard)</span>
              <span>48px (Vibrant)</span>
            </div>
          </div>

          {/* Live Interactive Sandbox */}
          <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center space-y-2 select-none relative overflow-hidden group hover:border-accent/50 transition-colors">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-muted group-hover:text-foreground transition-colors">
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Interactive Ripple Sandbox</span>
            </div>
            <p className="text-xs text-muted max-w-sm mx-auto">
              Click or tap anywhere inside this test container to preview your active color and diameter settings in real-time.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent bg-accent/10 px-3 py-1 rounded-full border border-accent/20">
                <MousePointerClick className="h-3 w-3" />
                Click Here to Test
              </span>
            </div>
          </div>

          {/* Reset Button */}
          <div className="flex justify-end pt-2 border-t border-border">
            <button
              type="button"
              onClick={resetVisualPreferences}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground hover:bg-panel-hover px-3 py-2 rounded-md transition-colors cursor-pointer border border-border"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Visuals to Default</span>
            </button>
          </div>
        </section>

        {/* Section 2: Privacy & Local Storage Overview */}
        <section className="rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-easy/10 text-easy border border-easy/20">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Local Data Privacy</h2>
              <p className="text-xs sm:text-sm text-muted">
                AlgoTrace is 100% client-side. Your algorithms never leave your device.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <HardDrive className="h-3.5 w-3.5 text-accent" />
                <span>Saved Problem Code</span>
              </div>
              <p className="text-[11px] text-muted">
                TypeScript & JS solutions are auto-saved locally per problem ID in localStorage.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Eye className="h-3.5 w-3.5 text-easy" />
                <span>Theme & UI State</span>
              </div>
              <p className="text-[11px] text-muted">
                Dark/Light theme preferences and custom click ripple parameters are persisted safely.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-lc-blue" />
                <span>Zero Telemetry</span>
              </div>
              <p className="text-[11px] text-muted">
                No analytics trackers, third-party cookies, or cloud database storage dependencies.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Danger Zone */}
        <section className="rounded-xl border border-red-500/30 bg-red-500/5 dark:border-red-500/20 dark:bg-red-950/10 p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-red-500/20 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500 border border-red-500/20">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-red-500 dark:text-red-400">Danger Zone</h2>
              <p className="text-xs sm:text-sm text-muted">
                Irreversible actions that completely purge client-side persistent storage.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-background/80 border border-red-500/20">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-foreground">Clear All Local Data</span>
              <p className="text-xs text-muted max-w-lg leading-relaxed">
                Permanently wipes all saved problem codes, custom test cases, visual click preferences, and theme selections from your browser.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmInput('');
                setIsDangerModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-red-700 active:scale-95 cursor-pointer shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All Local Data</span>
            </button>
          </div>
        </section>
      </main>

      {/* Confirmation Modal */}
      {isDangerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="w-full max-w-md rounded-xl border border-red-500/30 bg-panel p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="modal-title" className="text-base font-bold text-foreground">
                    Clear All Local Data?
                  </h3>
                  <p className="text-xs text-red-500 dark:text-red-400 font-medium">
                    This action is immediate and cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDangerModalOpen(false)}
                className="text-muted hover:text-foreground transition-colors p-1 rounded-md"
                aria-label="Close confirmation dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Warning List */}
            <div className="rounded-lg border border-red-500/20 bg-background/80 p-3.5 space-y-2 text-xs text-muted">
              <p className="font-semibold text-foreground">
                Confirming will permanently wipe the following:
              </p>
              <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed">
                <li>All saved solutions in TypeScript & JavaScript for all problems</li>
                <li>All custom test cases and input modifications</li>
                <li>Your customized click burst color and size preferences</li>
                <li>Theme store cache (reverts to dark theme default)</li>
              </ul>
            </div>

            {/* Strict Typing Protection */}
            <div className="space-y-2">
              <label htmlFor="confirm-input" className="text-xs text-muted block">
                To confirm, type <span className="font-mono font-bold text-red-500">CLEAR</span> below:
              </label>
              <input
                id="confirm-input"
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="CLEAR"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground outline-hidden focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDangerModalOpen(false)}
                disabled={isClearing}
                className="rounded-lg border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-panel-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleWipeData}
                disabled={confirmInput.trim() !== 'CLEAR' || isClearing}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-all shadow-xs ${
                  confirmInput.trim() === 'CLEAR' && !isClearing
                    ? 'bg-red-600 hover:bg-red-700 cursor-pointer active:scale-95'
                    : 'bg-red-600/40 cursor-not-allowed opacity-50'
                }`}
              >
                {isClearing ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Wiping Storage...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Wipe Everything & Reload</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
