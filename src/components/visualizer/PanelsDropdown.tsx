"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  LayoutGrid,
  ChevronDown,
  Code,
  Layers,
  Variable,
  Database,
  Check,
} from "lucide-react";

export interface PanelsDropdownProps {
  isFloatingCodeOpen: boolean;
  toggleFloatingCode: () => void;
  isCallStackOpen: boolean;
  toggleCallStack: () => void;
  isFloatingVariablesOpen: boolean;
  toggleFloatingVariables: () => void;
  isFloatingHashMapOpen: boolean;
  toggleFloatingHashMap: () => void;
  hasMaps: boolean;
}

export function PanelsDropdown({
  isFloatingCodeOpen,
  toggleFloatingCode,
  isCallStackOpen,
  toggleCallStack,
  isFloatingVariablesOpen,
  toggleFloatingVariables,
  isFloatingHashMapOpen,
  toggleFloatingHashMap,
  hasMaps,
}: PanelsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const activeCount =
    (isFloatingCodeOpen ? 1 : 0) +
    (isCallStackOpen ? 1 : 0) +
    (isFloatingVariablesOpen ? 1 : 0) +
    (isFloatingHashMapOpen ? 1 : 0);

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        id="panels-dropdown-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-700 bg-zinc-800/80 backdrop-blur text-xs font-medium text-zinc-200 shadow-md hover:bg-zinc-700/60 hover:text-white transition-all cursor-pointer select-none active:scale-95"
        title="Toggle Panels"
        aria-label="Toggle Panels"
        aria-expanded={isOpen}
      >
        <LayoutGrid className="h-3.5 w-3.5 text-easy" />
        <span>Panels</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-easy/20 border border-easy/40 text-easy px-1.5 py-0.2 text-[10px] font-mono font-medium">
            {activeCount}
          </span>
        )}
        <ChevronDown
          className={`h-3 w-3 text-zinc-400 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1.5 z-[70] min-w-[195px] rounded-lg border border-border/80 bg-panel/95 backdrop-blur-md p-1.5 shadow-2xl flex flex-col gap-0.5 animate-in fade-in zoom-in-95 select-none text-xs pointer-events-auto">
          {/* Item 1: Code Editor */}
          <button
            type="button"
            id="panel-item-code"
            onClick={() => {
              toggleFloatingCode();
            }}
            className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-panel-hover transition-colors cursor-pointer text-left w-full"
          >
            <div className="flex items-center gap-2">
              <Code className="h-3.5 w-3.5 text-easy" />
              <span className="font-medium text-foreground">Code Editor</span>
              <span className="text-[10px] text-muted font-mono">(C)</span>
            </div>
            {isFloatingCodeOpen && (
              <Check className="h-3.5 w-3.5 text-easy shrink-0" />
            )}
          </button>

          {/* Item 2: Call Stack */}
          <button
            type="button"
            id="panel-item-stack"
            onClick={() => {
              toggleCallStack();
            }}
            className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-panel-hover transition-colors cursor-pointer text-left w-full"
          >
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-medium" />
              <span className="font-medium text-foreground">Call Stack</span>
              <span className="text-[10px] text-muted font-mono">(S)</span>
            </div>
            {isCallStackOpen && (
              <Check className="h-3.5 w-3.5 text-easy shrink-0" />
            )}
          </button>

          {/* Item 3: Variables */}
          <button
            type="button"
            id="panel-item-vars"
            onClick={() => {
              toggleFloatingVariables();
            }}
            className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-panel-hover transition-colors cursor-pointer text-left w-full"
          >
            <div className="flex items-center gap-2">
              <Variable className="h-3.5 w-3.5 text-purple-400" />
              <span className="font-medium text-foreground">Variables</span>
            </div>
            {isFloatingVariablesOpen && (
              <Check className="h-3.5 w-3.5 text-easy shrink-0" />
            )}
          </button>

          {/* Item 4: Hash Maps */}
          <button
            type="button"
            id="panel-item-hashmaps"
            onClick={() => {
              toggleFloatingHashMap();
            }}
            className="flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-panel-hover transition-colors cursor-pointer text-left w-full"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Database className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="font-medium text-foreground truncate">
                Hash Maps
              </span>
              {hasMaps && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              )}
            </div>
            {isFloatingHashMapOpen && (
              <Check className="h-3.5 w-3.5 text-easy shrink-0" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
