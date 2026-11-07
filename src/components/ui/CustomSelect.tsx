"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  count?: number;
}

export interface CustomSelectGroup {
  group: string;
  options: CustomSelectOption[];
}

export interface CustomSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  items: (CustomSelectOption | CustomSelectGroup)[];
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

function isGroup(
  item: CustomSelectOption | CustomSelectGroup,
): item is CustomSelectGroup {
  return "group" in item && Array.isArray((item as CustomSelectGroup).options);
}

export function CustomSelect({
  id,
  value,
  onChange,
  items,
  placeholder = "Select...",
  className = "w-44",
  ariaLabel,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Find active label
  const activeLabel = useMemo(() => {
    for (const item of items) {
      if (isGroup(item)) {
        const found = item.options.find(
          (opt) => opt.value.toLowerCase() === value.toLowerCase(),
        );
        if (found) return found.label;
      } else {
        if (item.value.toLowerCase() === value.toLowerCase()) {
          return item.label;
        }
      }
    }
    return value || placeholder;
  }, [items, value, placeholder]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Hidden native select for form serialization, accessibility, and SSR test compatibility */}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        aria-label={ariaLabel || placeholder}
        tabIndex={-1}
      >
        {items.map((item, idx) => {
          if (isGroup(item)) {
            return (
              <optgroup key={`grp-${idx}`} label={item.group}>
                {item.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            );
          }
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>

      {/* Styled Interactive Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        className="h-8 w-full rounded-lg border border-border/80 bg-background px-2.5 py-1 text-xs text-foreground flex items-center justify-between cursor-pointer focus:outline-none focus:border-accent hover:border-border transition-colors select-none"
      >
        <span className="truncate pr-1 text-left">{activeLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-muted shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-foreground" : ""
          }`}
        />
      </button>

      {/* Scrollable Custom Dropdown Menu with Max-Height */}
      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel || placeholder}
          style={{ backgroundColor: "#121214", opacity: 1 }}
          className="absolute right-0 top-full mt-1.5 w-full min-w-[210px] max-h-56 overflow-y-auto rounded-lg border border-zinc-700 bg-[#121214] bg-zinc-900 opacity-100 isolate p-1 shadow-2xl z-[120] custom-scrollbar animate-in fade-in zoom-in-95"
        >
          {items.map((item, idx) => {
            if (isGroup(item)) {
              return (
                <div key={`grp-${idx}`} className="py-1">
                  <div className="px-2 py-0.5 text-[10px] font-semibold text-muted/80 uppercase tracking-wider">
                    {item.group}
                  </div>
                  {item.options.map((opt) => {
                    const isSelected =
                      opt.value.toLowerCase() === value.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={opt.value}
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(opt.value);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer text-left ${
                          isSelected
                            ? "bg-accent/15 text-accent font-semibold"
                            : "text-foreground hover:bg-zinc-800/80"
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-accent shrink-0 ml-1.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            }

            const isSelected = item.value.toLowerCase() === value.toLowerCase();
            return (
              <button
                type="button"
                key={item.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(item.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer text-left ${
                  isSelected
                    ? "bg-accent/15 text-accent font-semibold"
                    : "text-foreground hover:bg-zinc-800/80"
                }`}
              >
                <span className="truncate">{item.label}</span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 text-accent shrink-0 ml-1.5" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
