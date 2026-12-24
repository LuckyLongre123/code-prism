"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface VideoChapter {
  id: string;
  time: number;
  timeLabel: string;
  title: string;
  description: string;
}

const CHAPTERS: readonly VideoChapter[] = [
  {
    id: "traversal",
    time: 0,
    timeLabel: "0s",
    title: "Live pointer traversal",
    description: "HEAD, SLOW, FAST on cycle",
  },
  {
    id: "inline-eval",
    time: 6,
    timeLabel: "6s",
    title: "Floating code and inline eval",
    description: "Draggable code & inline eval",
  },
  {
    id: "detected",
    time: 11,
    timeLabel: "11s",
    title: "Cycle detected",
    description: "Collision at -4 returns true",
  },
];

export function HeroVideoStage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [manualPaused, setManualPaused] = useState<boolean>(false);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion) {
      video.pause();
      setIsPlaying(false);
    } else if (!manualPaused && typeof IntersectionObserver === "undefined") {
      video.play().catch(() => {});
    }
  }, [prefersReducedMotion, manualPaused]);

  useEffect(() => {
    const container = stageRef.current;
    const video = videoRef.current;
    if (!container || !video || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!videoRef.current) return;
        if (entry.isIntersecting) {
          if (!manualPaused && !prefersReducedMotion) {
            videoRef.current.play().catch(() => {});
          }
        } else {
          videoRef.current.pause();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [manualPaused, prefersReducedMotion]);

  const handleTogglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setManualPaused(false);
      video.play().catch(() => {});
    } else {
      setManualPaused(true);
      video.pause();
    }
  };

  const handleJumpChapter = (index: number, timeSeconds: number) => {
    setActiveChapter(index);
    setManualPaused(false);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = timeSeconds;
    video.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;
    const nextChapter = t >= 11 ? 2 : t >= 6 ? 1 : 0;
    setActiveChapter((prev) => (prev !== nextChapter ? nextChapter : prev));
  };

  return (
    <div ref={stageRef} className="w-full min-w-0 space-y-3">
      {/* Clean 1px Framed Product Video Stage (parent handles click-to-toggle; pointer-events-none blocks PiP overlay) */}
      <button
        type="button"
        onClick={handleTogglePlayback}
        aria-label={isPlaying ? "Pause demo video" : "Play demo video"}
        className="relative block w-full text-left overflow-hidden rounded-xl border border-border bg-panel shadow-sm dark:shadow-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <video
          ref={videoRef}
          className="w-full h-auto block -mt-[2.5%] -mb-[2.5%] bg-panel pointer-events-none"
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate"
          poster="/demo/demo-poster.webp"
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          aria-label="CodePrism time-travel debugging Linked List Cycle walkthrough"
        >
          <source src="/demo/demo-dark.webm" type="video/webm" />
          <source src="/demo/demo-dark.mp4" type="video/mp4" />
        </video>
      </button>

      {/* Playback Control + 3-Chapter Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)] gap-2 items-stretch">
        <button
          type="button"
          onClick={handleTogglePlayback}
          aria-label={isPlaying ? "Pause demo video" : "Play demo video"}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-border bg-panel px-3.5 py-2 text-xs font-medium text-foreground hover:bg-panel-hover transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-easy-text" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-easy-text" aria-hidden="true" />
              <span>Play</span>
            </>
          )}
        </button>

        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0"
          role="tablist"
          aria-label="Demo video chapters"
        >
          {CHAPTERS.map((chapter, idx) => {
            const isSelected = activeChapter === idx;
            return (
              <button
                key={chapter.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleJumpChapter(idx, chapter.time)}
                className={`relative flex flex-col items-start justify-center rounded-lg border px-3.5 py-2.5 text-left min-h-[44px] min-w-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? "border-transparent text-foreground"
                    : "border-border bg-panel/50 text-muted-fg hover:bg-panel hover:text-foreground"
                }`}
              >
                {isSelected && (
                  <motion.span
                    aria-hidden="true"
                    layoutId={
                      prefersReducedMotion ? undefined : "hero-chapter-active"
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="pointer-events-none absolute inset-0 rounded-lg border border-accent/60 bg-panel"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2 text-xs font-semibold text-foreground w-full min-w-0">
                  <span
                    className={`font-mono shrink-0 ${
                      isSelected ? "text-accent-text" : "text-muted"
                    }`}
                  >
                    {chapter.timeLabel}
                  </span>
                  <span className="leading-snug">{chapter.title}</span>
                </span>
                <span className="relative z-10 text-xs text-muted mt-0.5 leading-snug">
                  {chapter.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
