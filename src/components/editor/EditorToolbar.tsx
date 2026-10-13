'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Code2, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import { ResetConfirmModal } from './ResetConfirmModal';

export type EditorLanguage = 'typescript' | 'javascript';

export interface SupportedLanguage {
  id: EditorLanguage;
  label: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { id: 'typescript', label: 'TypeScript' },
  { id: 'javascript', label: 'JavaScript' },
];

interface EditorToolbarProps {
  language: EditorLanguage;
  onLanguageChange: (lang: EditorLanguage) => void;
  onFormat: () => void;
  onReset: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export function EditorToolbar({
  language,
  onLanguageChange,
  onFormat,
  onReset,
  isFullscreen,
  onToggleFullscreen,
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
      <div className="flex h-10 items-center justify-between border-b border-border bg-panel px-3 select-none">
        {/* Left: Scalable Language Dropdown Selector */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            className="flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-panel-hover"
          >
            <span>{currentLang.label}</span>
            <ChevronDown className={`h-3 w-3 text-muted transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              className="absolute left-0 top-full z-30 mt-1 min-w-[120px] rounded-md border border-border bg-panel p-1 shadow-lg animate-in fade-in zoom-in-95 duration-100"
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
                  className={`w-full rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                    lang.id === language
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

        {/* Right: Format and Reset Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onFormat}
            title="Format Code (Alt+Shift+F)"
            aria-label="Format Code"
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95"
          >
            <Code2 className="h-3.5 w-3.5 text-easy" />
            <span className="hidden sm:inline">Format</span>
          </button>

          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            title="Reset Code Template"
            aria-label="Reset Code Template"
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5 text-muted-fg" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              aria-label="Full Screen"
              className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted transition-colors hover:bg-panel-hover hover:text-foreground active:scale-95"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-muted-fg" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-muted-fg" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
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
