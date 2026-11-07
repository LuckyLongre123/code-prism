"use client";

import React from "react";
import { Check, AlertTriangle } from "lucide-react";

export interface ToastProps {
  message: string;
  isVisible: boolean;
  icon?: React.ReactNode;
  position?: "bottom-right" | "top-center" | "top-right";
  variant?: "default" | "warning";
}

/**
 * Themed Toast notification component adapting to both light and dark themes
 * using semantic Tailwind tokens (bg-panel, border-border, text-foreground, shadow-lg).
 */
export function Toast({
  message,
  isVisible,
  icon,
  position = "bottom-right",
  variant = "default",
}: ToastProps) {
  if (!isVisible) return null;

  const positionClasses =
    position === "top-center"
      ? "fixed top-14 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2"
      : position === "top-right"
        ? "fixed top-14 right-4 z-50 animate-in fade-in slide-in-from-top-2"
        : "absolute bottom-4 right-4 z-40 animate-in fade-in slide-in-from-bottom-2";

  const isWarning = variant === "warning";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none flex items-center gap-2.5 rounded-lg border ${
        isWarning ? "border-amber-500/30" : "border-border"
      } bg-panel px-3.5 py-2 text-xs font-medium text-foreground shadow-lg backdrop-blur-md transition-all duration-200 ${positionClasses}`}
    >
      <div
        className={`flex h-4 w-4 items-center justify-center rounded-full shrink-0 ${
          isWarning ? "bg-amber-500/20 text-amber-500" : "bg-easy/20 text-easy"
        }`}
      >
        {icon ??
          (isWarning ? (
            <AlertTriangle className="h-3 w-3 text-amber-500" />
          ) : (
            <Check className="h-3 w-3 text-easy" />
          ))}
      </div>
      <span>{message}</span>
    </div>
  );
}
