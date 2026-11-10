"use client";

import {
  Check,
  ChevronDown,
  Code2,
  Expand,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Shrink,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ResetConfirmModal } from "./ResetConfirmModal";

export type EditorLanguage = "typescript" | "javascript" | "cpp";

export interface SupportedLanguage {
  id: EditorLanguage;
  label: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { id: "typescript", label: "TypeScript" },
  { id: "javascript", label: "JavaScript" },
  { id: "cpp", label: "C++" },
];

export type SaveStatus = "saving" | "saved";

interface EditorToolbarProps {
  language: EditorLanguage;
  onLanguageChange: (lang: EditorLanguage) => void;
  onFormat: () => void | boolean | Promise<void | boolean>;
  onReset: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  isFormattedOverride?: boolean;
  saveStatus?: SaveStatus;
}

export function EditorToolbar({
  language,
  onLanguageChange,
  onFormat,
  onReset,
  onZoomIn,
  onZoomOut,
  isFullscreen,
  onToggleFullscreen,
  isFocusMode = false,
  onToggleFocusMode,
  isFormattedOverride,
  saveStatus = "saved",
}: EditorToolbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [isFormatted, setIsFormatted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const formatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectiveIsFormatted = isFormattedOverride ?? isFormatted;

  // Close dropdown on click outside & clean up format feedback timeout on unmount
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (formatTimerRef.current) {
        clearTimeout(formatTimerRef.current);
      }
    };
  }, []);

  const handleFormatClick = async () => {
    try {
      const result = await onFormat();
      if (result === false) return;
      setIsFormatted(true);
      if (formatTimerRef.current) {
        clearTimeout(formatTimerRef.current);
      }
      formatTimerRef.current = setTimeout(() => {
        setIsFormatted(false);
        formatTimerRef.current = null;
      }, 1500);
    } catch {
      // Ignore formatting error and preserve default button state
    }
  };

  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === language) ??
    SUPPORTED_LANGUAGES[0];

  return (
    <>
      <div className="relative z-40 flex h-10 shrink-0 items-center justify-between border-b border-border bg-panel px-2.5 sm:px-3 select-none">
        {/* Left: Language Selection Dropdown & Zoom Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Scalable Language Dropdown Selector */}
          <div className="relative z-50" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              aria-label={currentLang.label}
              className="flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium text-foreground transition-all active:scale-95 hover:bg-panel-hover cursor-pointer"
            >
              <span className="hidden sm:inline">{currentLang.label}</span>
              <span className="sm:hidden font-mono text-xs">
                {currentLang.id === "typescript"
                  ? "TS"
                  : currentLang.id === "javascript"
                    ? "JS"
                    : "C++"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-muted transition-transform duration-150 ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="listbox"
                className="absolute left-0 top-full z-50 mt-1 min-w-[130px] rounded-md border border-border bg-panel p-1 shadow-2xl animate-in fade-in zoom-in-95 duration-100"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    role="option"
                    aria-selected={lang.id === language}
                    onClick={() => {
                      onLanguageChange(lang.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full rounded px-2.5 py-1.5 text-left text-xs sm:text-sm transition-colors ${lang.id === language
                        ? "bg-easy/10 font-semibold text-easy"
                        : "text-foreground hover:bg-panel-hover"
                      }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Font Size UI Zoom Controls (+ / -) directly next to Language Selector */}
          {(onZoomIn || onZoomOut) && (
            <div className="flex items-center rounded-md border border-border bg-background/80 p-0.5 shadow-2xs">
              {onZoomIn && (
                <button
                  type="button"
                  onClick={onZoomIn}
                  title="Zoom In Font (Ctrl++ or Ctrl+Scroll Up)"
                  aria-label="Zoom In"
                  className="flex h-6 w-6 items-center justify-center rounded text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95 cursor-pointer"
                >
                  <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-fg" />
                </button>
              )}

              {onZoomOut && (
                <button
                  type="button"
                  onClick={onZoomOut}
                  title="Zoom Out Font (Ctrl+- or Ctrl+Scroll Down)"
                  aria-label="Zoom Out"
                  className="flex h-6 w-6 items-center justify-center rounded text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95 cursor-pointer"
                >
                  <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-fg" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center: State-Aware Inline Save Status */}
        <div
          className="flex items-center gap-1.5 text-xs text-muted"
          aria-live="polite"
        >
          {saveStatus === "saving" ? (
            <span className="flex items-center gap-1.5 font-medium text-accent animate-pulse">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              <span>Saving...</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-muted hover:text-foreground transition-colors">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-easy" />
              <span>Auto-saved</span>
            </span>
          )}
        </div>

        {/* Right: Focus, Format, Reset, and Full Screen Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 xl:gap-2">
          {onToggleFocusMode && (
            <button
              id="editor-focus-mode-btn"
              type="button"
              onClick={onToggleFocusMode}
              aria-pressed={Boolean(isFocusMode)}
              title={
                isFocusMode
                  ? "Exit Focus Mode — Restore Layout & Suggestions (Esc)"
                  : "Focus Mode — Expand Editor & Disable Suggestions"
              }
              aria-label="Focus Mode"
              className={`flex items-center justify-center gap-1.5 rounded px-2 py-1 text-xs sm:text-sm transition-all active:scale-95 cursor-pointer border ${isFocusMode
                  ? "bg-accent/15 text-accent border-accent/40 font-semibold shadow-2xs"
                  : "border-transparent text-muted hover:bg-panel-hover hover:text-foreground"
                }`}
            >
              {isFocusMode ? (
                <Shrink
                  className="h-4 w-4 text-accent shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Expand
                  className="h-4 w-4 text-muted-fg shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="hidden sm:inline-block">Focus</span>
            </button>
          )}

          <button
            id="editor-format-btn"
            type="button"
            onClick={handleFormatClick}
            title="Format Code (Alt+Shift+F)"
            aria-label="Format Code"
            className={`flex items-center justify-center gap-1.5 rounded p-1.5 xl:px-2.5 xl:py-1 text-xs sm:text-sm transition-all duration-200 active:scale-95 cursor-pointer border xl:min-w-[108px] ${effectiveIsFormatted
                ? "bg-easy/15 text-easy border-easy/40 font-semibold shadow-2xs"
                : "border-transparent text-muted hover:bg-panel-hover hover:text-foreground"
              }`}
          >
            {effectiveIsFormatted ? (
              <>
                <Check
                  className="h-4 w-4 text-easy shrink-0 transition-transform duration-200 scale-105"
                  aria-hidden="true"
                />
              </>
            ) : (
              <>
                <Code2
                  className="h-4 w-4 text-easy shrink-0 transition-transform duration-200"
                  aria-hidden="true"
                />
                <span className="hidden xl:inline-block">Format</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            title="Reset Code Template"
            aria-label="Reset Code Template"
            className="flex items-center justify-center gap-1.5 rounded p-1.5 xl:px-2.5 xl:py-1 text-xs sm:text-sm text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-muted-fg shrink-0" />
            <span className="hidden xl:inline-block">Reset</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? "Exit Full Screen" : "Full Screen"}
              aria-label={isFullscreen ? "Exit Full Screen" : "Full Screen"}
              className="hidden md:flex items-center justify-center gap-1.5 rounded p-1.5 xl:px-2.5 xl:py-1 text-xs sm:text-sm text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-muted-fg shrink-0" />
              ) : (
                <Maximize2 className="h-4 w-4 text-muted-fg shrink-0" />
              )}
              <span className="hidden xl:inline-block">
                {isFullscreen ? "Exit Full Screen" : "Full Screen"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Live status announcement outside toolbar buttons for screen readers */}
      <span className="sr-only" role="status" aria-live="polite">
        {effectiveIsFormatted ? "Code formatted" : ""}
      </span>

      {/* Reset Confirmation Modal */}
      <ResetConfirmModal
        isOpen={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={() => {
          onReset();
          setResetModalOpen(false);
        }}
      />
    </>
  );
}
