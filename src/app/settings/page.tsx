'use client';

import { Navbar } from '@/components/navbar/Navbar';
import { safeLocalStorage } from '@/lib/storage/safe-storage';
import {
  PRESET_CLICK_EFFECT_COLORS,
  useSettingsStore,
} from '@/lib/store/settings-store';
import {
  AlertTriangle,
  Check,
  Code2,
  Crosshair,
  Eye,
  HardDrive,
  Image as ImageIcon,
  Lock,
  MousePointer,
  MousePointerClick,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import React, { useRef, useState } from 'react';

export default function SettingsPage() {
  const {
    // Click animations
    clickEffectEnabled,
    clickEffectColor,
    clickEffectSize,
    setClickEffectEnabled,
    setClickEffectColor,
    setClickEffectSize,

    // Cursor preferences
    cursorStyle,
    cursorColor,
    customCursorImage,
    setCursorStyle,
    setCursorColor,
    setCustomCursorImage,

    resetVisualPreferences,
  } = useSettingsStore();

  const [isDangerModalOpen, setIsDangerModalOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState('');
  const [isClearing, setIsClearing] = useState(false);

  const [customHex, setCustomHex] = useState(clickEffectColor);
  const [customCursorHex, setCustomCursorHex] = useState(cursorColor);
  const [cursorUploadError, setCursorUploadError] = useState<string | null>(null);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync customHex when store changes
  React.useEffect(() => {
    setCustomHex(clickEffectColor);
  }, [clickEffectColor]);

  React.useEffect(() => {
    setCustomCursorHex(cursorColor);
  }, [cursorColor]);

  const handleCustomHexChange = (value: string) => {
    setCustomHex(value);
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      setClickEffectColor(value);
    }
  };

  const handleCustomCursorHexChange = (value: string) => {
    setCustomCursorHex(value);
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      setCursorColor(value);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Strict 100KB limit (100 * 1024 bytes)
    if (file.size > 100 * 1024) {
      setCursorUploadError('File must be under 100KB.');
      setUploadSuccessMessage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Accept standard web image formats (PNG, JPG/JPEG, SVG)
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    const validExt = /\.(png|jpe?g|svg)$/i.test(file.name);

    if (!validTypes.includes(file.type) && !validExt) {
      setCursorUploadError('Please select a PNG, JPG, or SVG image.');
      setUploadSuccessMessage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setCursorUploadError(null);
    const reader = new FileReader();
    reader.onload = (loadEvt) => {
      const rawDataUrl = loadEvt.target?.result as string;
      if (!rawDataUrl) return;

      const img = new Image();
      img.onload = () => {
        try {
          // Auto-resize on canvas to 32x32 for native browser cursor support
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 32;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, 32, 32);
            const resizedDataUrl = canvas.toDataURL('image/png');
            setCustomCursorImage(resizedDataUrl);
            setCursorStyle('custom');
            setCursorUploadError(null);
            setUploadSuccessMessage('Image resized for cursor support (32x32)');
          }
        } catch {
          setCursorUploadError('Could not process image.');
        }
      };
      img.onerror = () => {
        setCursorUploadError('Failed to load image file.');
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomImage = () => {
    setCustomCursorImage(null);
    setCursorStyle('default');
    setCursorUploadError(null);
    setUploadSuccessMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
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

    // Reload to re-initialize clean default store states
    setTimeout(() => {
      window.location.reload();
    }, 250);
  };

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden bg-background text-foreground transition-colors duration-200">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-14 space-y-8">
        {/* Page Header */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Settings
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-2xl leading-relaxed">
            Personalize your visual experience and manage your local data.
          </p>
        </div>

        {/* Section 1: Click Animation Settings */}
        <section className="rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent border border-accent/20">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Click Animations</h2>
              <p className="text-xs sm:text-sm text-muted">
                Customize the visual ripple effect that triggers on click or tap.
              </p>
            </div>
          </div>

          {/* Toggle Click Effect */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-background border border-border">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MousePointerClick className="h-4 w-4 text-accent" />
                <span className="text-sm font-semibold text-foreground">Show click animations</span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${clickEffectEnabled
                    ? 'bg-easy/10 text-easy border border-easy/20'
                    : 'bg-muted/10 text-muted border border-border'
                    }`}
                >
                  {clickEffectEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-muted max-w-md">
                Plays a quick ripple effect whenever you click or tap.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setClickEffectEnabled(!clickEffectEnabled)}
              aria-label={clickEffectEnabled ? 'Disable click animation' : 'Enable click animation'}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${clickEffectEnabled ? 'bg-accent' : 'bg-border'
                }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${clickEffectEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
              />
            </button>
          </div>

          {/* Color Customization */}
          <div className={`space-y-4 transition-opacity duration-200 ${clickEffectEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <label className="text-xs sm:text-sm font-semibold text-foreground block">
              Animation Color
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
                    className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-all cursor-pointer ${isSelected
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
                Pick a preset or enter any hex color.
              </span>
            </div>
          </div>

          {/* Size Slider */}
          <div className={`space-y-3 transition-opacity duration-200 ${clickEffectEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <div className="flex items-center justify-between">
              <label htmlFor="effect-size-slider" className="text-xs sm:text-sm font-semibold text-foreground">
                Animation Size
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
              <span>Small</span>
              <span>Medium</span>
              <span>Large</span>
            </div>
          </div>

          {/* Live Interactive Sandbox */}
          <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center space-y-2 select-none relative overflow-hidden group hover:border-accent/50 transition-colors">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-muted group-hover:text-foreground transition-colors">
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Preview Click Animation</span>
            </div>
            <p className="text-xs text-muted max-w-sm mx-auto">
              Click anywhere in this box to test your animation settings live.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent bg-accent/10 px-3 py-1 rounded-full border border-accent/20">
                <MousePointerClick className="h-3 w-3" />
                Click here to test
              </span>
            </div>
          </div>
        </section>

        {/* Section 2: Cursor Preferences */}
        <section className="rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-easy/10 text-easy border border-easy/20">
              <MousePointer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Cursor Preferences</h2>
              <p className="text-xs sm:text-sm text-muted">
                Choose your cursor style, color, or upload your own custom image.
              </p>
            </div>
          </div>

          {/* Cursor Style Selection */}
          <div className="space-y-3">
            <label className="text-xs sm:text-sm font-semibold text-foreground block">
              Cursor Shape
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Default Shape */}
              <button
                type="button"
                onClick={() => setCursorStyle('default')}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-lg border text-center transition-all cursor-pointer ${cursorStyle === 'default'
                  ? 'border-accent bg-accent/5 ring-1 ring-accent text-accent font-semibold'
                  : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover'
                  }`}
              >
                <MousePointer className="h-5 w-5" />
                <span className="text-xs">Default Pointer</span>
              </button>

              {/* Crosshair Shape */}
              <button
                type="button"
                onClick={() => setCursorStyle('crosshair')}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-lg border text-center transition-all cursor-pointer ${cursorStyle === 'crosshair'
                  ? 'border-accent bg-accent/5 ring-1 ring-accent text-accent font-semibold'
                  : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover'
                  }`}
              >
                <Crosshair className="h-5 w-5" />
                <span className="text-xs">Crosshair</span>
              </button>

              {/* Code Shape */}
              <button
                type="button"
                onClick={() => setCursorStyle('code')}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-lg border text-center transition-all cursor-pointer ${cursorStyle === 'code'
                  ? 'border-accent bg-accent/5 ring-1 ring-accent text-accent font-semibold'
                  : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover'
                  }`}
              >
                <Code2 className="h-5 w-5" />
                <span className="text-xs">Code &lt; / &gt;</span>
              </button>

              {/* Custom Uploaded Image Option (if available) */}
              <button
                type="button"
                disabled={!customCursorImage}
                onClick={() => customCursorImage && setCursorStyle('custom')}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-lg border text-center transition-all ${!customCursorImage
                  ? 'border-border/60 bg-background/50 text-muted/40 cursor-not-allowed'
                  : cursorStyle === 'custom'
                    ? 'border-accent bg-accent/5 ring-1 ring-accent text-accent font-semibold cursor-pointer'
                    : 'border-border bg-background text-muted hover:text-foreground hover:bg-panel-hover cursor-pointer'
                  }`}
              >
                {customCursorImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={customCursorImage}
                    alt="Custom cursor"
                    className="h-5 w-5 object-contain"
                  />
                ) : (
                  <ImageIcon className="h-5 w-5" />
                )}
                <span className="text-xs">Custom Image</span>
              </button>
            </div>
          </div>

          {/* Cursor Color Tint (for Default, Crosshair, Code) */}
          {cursorStyle !== 'custom' && (
            <div className="space-y-4 pt-1">
              <label className="text-xs sm:text-sm font-semibold text-foreground block">
                Cursor Color
              </label>

              {/* Preset Color Swatches */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {[
                  { name: 'AlgoTrace Teal', hex: '#00B8A3' },
                  { name: 'Electric Blue', hex: '#3B82F6' },
                  { name: 'Amber Orange', hex: '#FFA116' },
                  { name: 'Snow White', hex: '#EFF1F6' },
                  { name: 'Neon Purple', hex: '#A855F7' },
                  { name: 'Crimson Rose', hex: '#F43F5E' },
                ].map((preset) => {
                  const isSelected = cursorColor.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setCursorColor(preset.hex);
                        setCustomCursorHex(preset.hex);
                      }}
                      className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-all cursor-pointer ${isSelected
                        ? 'border-accent bg-accent/5 ring-1 ring-accent'
                        : 'border-border bg-background hover:bg-panel-hover'
                        }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full shrink-0 shadow-xs flex items-center justify-center text-black"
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

              {/* Custom Hex Picker for Cursor */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 shadow-2xs">
                  <input
                    type="color"
                    value={cursorColor}
                    onChange={(e) => {
                      setCursorColor(e.target.value);
                      setCustomCursorHex(e.target.value);
                    }}
                    className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
                    aria-label="Pick custom cursor color"
                  />
                  <span className="text-xs text-muted font-mono">Hex</span>
                  <input
                    type="text"
                    value={customCursorHex}
                    onChange={(e) => handleCustomCursorHexChange(e.target.value)}
                    placeholder="#00B8A3"
                    maxLength={7}
                    className="w-20 text-xs font-mono font-medium text-foreground bg-transparent border-none outline-hidden focus:ring-0"
                  />
                </div>
                <span className="text-xs text-muted">
                  Tints standard arrow, crosshair, and code shapes.
                </span>
              </div>
            </div>
          )}

          {/* Custom Image Upload Section */}
          <div className="space-y-3 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs sm:text-sm font-semibold text-foreground block">
                  Upload Custom Cursor
                </span>
                <span className="text-xs text-muted">
                  Supports PNG, JPG, or SVG under 100KB.
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/svg+xml"
                onChange={handleFileUpload}
                className="hidden"
                id="cursor-file-upload"
              />

              <div className="flex items-center gap-2">
                <label
                  htmlFor="cursor-file-upload"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-panel-hover transition-colors cursor-pointer shadow-2xs"
                >
                  <Upload className="h-3.5 w-3.5 text-accent" />
                  <span>Upload custom image</span>
                </label>

                {customCursorImage && (
                  <button
                    type="button"
                    onClick={handleRemoveCustomImage}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/20 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {/* Upload Error Banner */}
            {cursorUploadError && (
              <p className="text-xs font-medium text-red-500">{cursorUploadError}</p>
            )}

            {/* Upload Success Note */}
            {uploadSuccessMessage && (
              <p className="text-xs font-medium text-easy flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5" />
                <span>{uploadSuccessMessage}</span>
              </p>
            )}

            {/* Custom Image Active Preview */}
            {customCursorImage && (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-easy/30 bg-easy/5">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-background border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customCursorImage}
                    alt="Active custom cursor"
                    className="h-6 w-6 object-contain"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-easy">
                    <Check className="h-3.5 w-3.5" />
                    <span>Custom image active</span>
                  </div>
                  <p className="text-[11px] text-muted">
                    Scaled to 32x32px and applied as your active pointer.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Reset Visuals & Cursor to Default */}
          <div className="flex justify-end pt-3 border-t border-border">
            <button
              type="button"
              onClick={resetVisualPreferences}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground hover:bg-panel-hover px-3 py-2 rounded-md transition-colors cursor-pointer border border-border"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset all visual settings to defaults</span>
            </button>
          </div>
        </section>

        {/* Section 3: Privacy & Storage */}
        <section className="rounded-xl border border-border bg-panel p-5 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-easy/10 text-easy border border-easy/20">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Privacy & Storage</h2>
              <p className="text-xs sm:text-sm text-muted">
                Everything runs locally in your browser. No accounts, no cookies, no tracking.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <HardDrive className="h-3.5 w-3.5 text-accent" />
                <span>Saved Code</span>
              </div>
              <p className="text-[11px] text-muted">
                Your TypeScript and JavaScript solutions are saved automatically in your browser&apos;s local storage.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Eye className="h-3.5 w-3.5 text-easy" />
                <span>Appearance & Settings</span>
              </div>
              <p className="text-[11px] text-muted">
                Your theme (dark/light), custom cursor, and animation preferences are remembered on this device.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-lc-blue" />
                <span>100% Private</span>
              </div>
              <p className="text-[11px] text-muted">
                We never send your code or telemetry to any external server.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Danger Zone */}
        <section className="rounded-xl border border-red-500/30 bg-red-500/5 dark:border-red-500/20 dark:bg-red-950/10 p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-red-500/20 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500 border border-red-500/20">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-red-500 dark:text-red-400">Danger Zone</h2>
              <p className="text-xs sm:text-sm text-muted">
                Permanently reset all local data stored in your browser.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-background/80 border border-red-500/20">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-foreground">Clear All Local Data</span>
              <p className="text-xs text-muted max-w-lg leading-relaxed">
                Removes all saved solutions, custom test cases, theme preferences, and visual settings from this browser.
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
              <span>Clear All Data</span>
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
                    Clear all local data?
                  </h3>
                  <p className="text-xs text-red-500 dark:text-red-400 font-medium">
                    This will reset AlgoTrace back to fresh defaults.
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
                This will permanently delete:
              </p>
              <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed">
                <li>Your saved code for all problems (TypeScript & JavaScript)</li>
                <li>Any custom test cases you&apos;ve added</li>
                <li>Click animations and cursor settings</li>
                <li>Theme preferences (resets to dark mode)</li>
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-all shadow-xs ${confirmInput.trim() === 'CLEAR' && !isClearing
                  ? 'bg-red-600 hover:bg-red-700 cursor-pointer active:scale-95'
                  : 'bg-red-600/40 cursor-not-allowed opacity-50'
                  }`}
              >
                {isClearing ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Clearing...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Data</span>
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
