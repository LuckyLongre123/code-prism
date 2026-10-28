'use client';

import { ChevronDown, Code2, Maximize2, Minimize2, RotateCcw, Plus, Minus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ResetConfirmModal } from './ResetConfirmModal';

export type EditorLanguage = 'typescript' | 'javascript' | 'cpp';

export interface SupportedLanguage {
  id: EditorLanguage;
  label: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { id: 'typescript', label: 'TypeScript' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'cpp', label: 'C++' },
];

export type SaveStatus = 'saving' | 'saved';

interface EditorToolbarProps {
  language: EditorLanguage;
  onLanguageChange: (lang: EditorLanguage) => void;
  onFormat: () => void;
  onReset: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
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
  saveStatus = 'saved',
}: EditorToolbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === language) ?? SUPPORTED_LANGUAGES[0];

  return (
    <>
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-2.5 sm:px-3 select-none">
        {/* Left: Language Selection Dropdown & Zoom Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Scalable Language Dropdown Selector */}
          <div className="relative" ref={dropdownRef}>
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
                {currentLang.id === 'typescript' ? 'TS' : currentLang.id === 'javascript' ? 'JS' : 'C++'}
              </span>
              <ChevronDown className={`h-3.5 w-3.5 text-muted transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div
                role="listbox"
                className="absolute left-0 top-full z-30 mt-1 min-w-[130px] rounded-md border border-border bg-panel p-1 shadow-lg animate-in fade-in zoom-in-95 duration-100"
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
                      ? 'bg-easy/10 font-semibold text-easy'
                      : 'text-foreground hover:bg-panel-hover'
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
        <div className="flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
          {saveStatus === 'saving' ? (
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

        {/* Right: Format and Reset Action Buttons */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onFormat}
            title="Format Code (Alt+Shift+F)"
            aria-label="Format Code"
            className="flex items-center gap-1.5 rounded px-2 sm:px-2.5 py-1 text-xs sm:text-sm text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95"
          >
            <Code2 className="h-4 w-4 text-easy" />
            <span className="hidden md:inline">Format</span>
          </button>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            title="Reset Code Template"
            aria-label="Reset Code Template"
            className="flex items-center gap-1.5 rounded px-2 sm:px-2.5 py-1 text-xs sm:text-sm text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95"
          >
            <RotateCcw className="h-4 w-4 text-muted-fg" />
            <span className="hidden md:inline">Reset</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              aria-label="Full Screen"
              className="hidden md:flex items-center gap-1.5 rounded px-2 sm:px-2.5 py-1 text-xs sm:text-sm text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-muted-fg" />
              ) : (
                <Maximize2 className="h-4 w-4 text-muted-fg" />
              )}
              <span className="hidden md:inline">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
            </button>
          )}
        </div>
      </div>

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
