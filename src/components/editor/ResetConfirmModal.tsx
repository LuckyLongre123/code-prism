"use client";

import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ResetConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ResetConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
}: ResetConfirmModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div
        className="w-full max-w-md rounded-lg border border-border bg-panel p-5 shadow-2xl text-foreground animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5 text-hard">
            <AlertTriangle className="h-5 w-5" />
            <h3
              id="reset-modal-title"
              className="text-sm font-semibold text-foreground"
            >
              Reset Code Template
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded p-1 text-muted hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted">
          Discard all your code changes and restore the default starter template
          for this problem?
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-panel-hover transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-hard px-3 py-1.5 text-xs font-semibold text-white hover:bg-hard/90 active:scale-95 transition-all"
          >
            Reset Code
          </button>
        </div>
      </div>
    </div>
  );
}
