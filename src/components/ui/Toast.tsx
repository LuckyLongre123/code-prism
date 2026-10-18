'use client';

import React from 'react';
import { Check } from 'lucide-react';

export interface ToastProps {
  message: string;
  isVisible: boolean;
  icon?: React.ReactNode;
}

/**
 * Themed Toast notification component adapting to both light and dark themes
 * using semantic Tailwind tokens (bg-panel, border-border, text-foreground, shadow-lg).
 */
export function Toast({ message, isVisible, icon }: ToastProps) {
  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-lg border border-border bg-panel px-3.5 py-2 text-xs font-medium text-foreground shadow-lg backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-2"
    >
      <div className="flex h-4 w-4 items-center justify-center rounded-full bg-easy/20 text-easy shrink-0">
        {icon ?? <Check className="h-3 w-3 text-easy" />}
      </div>
      <span>{message}</span>
    </div>
  );
}
