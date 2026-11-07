"use client";

import React, { useCallback, useRef, useState } from "react";

export interface UsePanelResizeOptions {
  initialWidth: number;
  initialHeight: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export function usePanelResize({
  initialWidth,
  initialHeight,
  minWidth = 240,
  minHeight = 120,
  maxWidth = 1600,
  maxHeight = 1200,
}: UsePanelResizeOptions) {
  const [size, setSize] = useState({
    width: initialWidth,
    height: initialHeight,
  });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const startResizing = useCallback(
    (direction: "right" | "bottom" | "bottomRight") =>
      (e: React.PointerEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const startX = e.clientX;
        const startY = e.clientY;
        const startW = sizeRef.current.width;
        const startH = sizeRef.current.height;

        const currentMaxWidth =
          typeof window !== "undefined"
            ? Math.min(maxWidth, window.innerWidth - 24)
            : maxWidth;
        const currentMaxHeight =
          typeof window !== "undefined"
            ? Math.min(maxHeight, window.innerHeight - 40)
            : maxHeight;

        const handlePointerMove = (ev: PointerEvent) => {
          ev.preventDefault();
          const deltaX = ev.clientX - startX;
          const deltaY = ev.clientY - startY;

          setSize((prev) => {
            let newW = prev.width;
            let newH = prev.height;

            if (direction === "right" || direction === "bottomRight") {
              newW = Math.max(
                minWidth,
                Math.min(currentMaxWidth, startW + deltaX),
              );
            }
            if (direction === "bottom" || direction === "bottomRight") {
              newH = Math.max(
                minHeight,
                Math.min(currentMaxHeight, startH + deltaY),
              );
            }

            return { width: Math.round(newW), height: Math.round(newH) };
          });
        };

        const handlePointerUp = () => {
          window.removeEventListener("pointermove", handlePointerMove);
          window.removeEventListener("pointerup", handlePointerUp);
          document.body.style.removeProperty("user-select");
        };

        document.body.style.userSelect = "none";
        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);
      },
    [minWidth, minHeight, maxWidth, maxHeight],
  );

  return {
    size,
    setSize,
    handleResizeRight: startResizing("right"),
    handleResizeBottom: startResizing("bottom"),
    handleResizeBottomRight: startResizing("bottomRight"),
  };
}

export function PanelResizeGrip({
  onResizeBottomRight,
  onResizeRight,
  onResizeBottom,
  enableEdges = true,
}: {
  onResizeBottomRight: (e: React.PointerEvent) => void;
  onResizeRight?: (e: React.PointerEvent) => void;
  onResizeBottom?: (e: React.PointerEvent) => void;
  enableEdges?: boolean;
}) {
  return (
    <>
      {enableEdges && onResizeRight && (
        <div
          onPointerDown={onResizeRight}
          className="nodrag absolute top-0 right-0 w-2 h-full cursor-e-resize z-40 select-none hover:bg-white/5 transition-colors"
          style={{ touchAction: "none" }}
          title="Drag to resize horizontally"
        />
      )}
      {enableEdges && onResizeBottom && (
        <div
          onPointerDown={onResizeBottom}
          className="nodrag absolute bottom-0 left-0 w-full h-2 cursor-s-resize z-40 select-none hover:bg-white/5 transition-colors"
          style={{ touchAction: "none" }}
          title="Drag to resize vertically"
        />
      )}
      <div
        onPointerDown={onResizeBottomRight}
        className="nodrag absolute bottom-0.5 right-0.5 w-4 h-4 cursor-se-resize z-50 flex items-end justify-end p-0.5 text-muted-foreground/40 hover:text-muted-foreground transition-colors group select-none pointer-events-auto"
        style={{ touchAction: "none" }}
        title="Drag to resize"
        aria-label="Resize panel"
      >
        <svg
          width="7"
          height="7"
          viewBox="0 0 7 7"
          fill="none"
          className="pointer-events-none group-hover:scale-110 transition-transform"
        >
          <path
            d="M6 1L1 6M6 3.5L3.5 6M6 6L6 6"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </>
  );
}
