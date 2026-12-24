"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Home,
  Info,
  LayoutGrid,
  Mail,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { SITE_LINKS } from "@/lib/config/site-links";
import { useThemeStore } from "@/lib/store/theme-store";

const emptySubscribe = () => () => {};

export interface MainNavbarProps {
  /** Optional pathname override for deterministic SSR testing */
  pathnameOverride?: string;
  /** Optional mobile drawer state override for SSR testing */
  mobileMenuOpenOverride?: boolean;
}

const NAV_LINKS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Problems", href: "/problems", icon: LayoutGrid },
  { label: "About", href: "/about", icon: Info },
  { label: "Contact", href: "/contact", icon: Mail },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

export function MainNavbar({
  pathnameOverride,
  mobileMenuOpenOverride,
}: MainNavbarProps = {}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const routePathname = usePathname();
  const pathname = pathnameOverride ?? routePathname;
  const isMobileOpen = mobileMenuOpenOverride ?? mobileMenuOpen;

  const headerRef = useRef<HTMLElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);

  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  // Safe client hydration detection
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Synchronize Zustand theme store state with <html class="dark|light">
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.remove("light");
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
    }
  }, [theme]);

  // Synchronize across browser tabs via storage events
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "codeprism-theme-store" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.state?.theme) {
            useThemeStore.getState().setTheme(parsed.state.theme);
          }
        } catch {
          // ignore invalid JSON
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Dismiss mobile drawer on Escape key or click outside
  useEffect(() => {
    if (!isMobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inHeader = headerRef.current?.contains(target) ?? false;
      const inDrawer = mobileDrawerRef.current?.contains(target) ?? false;
      if (!inHeader && !inDrawer) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isMobileOpen]);

  const checkIsActive = (href: string) => {
    if (!pathname) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between w-[95%] md:w-[92%] max-w-5xl px-4 md:px-6 py-3 rounded-full border border-border bg-panel/85 dark:border-border/80 dark:bg-panel/80 backdrop-blur-xl shadow-lg dark:shadow-2xl transition-all duration-300"
      >
        {/* Left: CodePrism Logo & Icon */}
        <Link
          href="/"
          aria-label="CodePrism Home"
          className="group flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 rounded-full"
        >
          <Image
            src="/brand/prism-icon.png"
            alt="CodePrism"
            width={32}
            height={32}
            priority
            className="h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0"
          />
          <span className="font-extrabold tracking-tight text-foreground select-none text-sm sm:text-base">
            Code<span className="text-accent-text">Prism</span>
          </span>
        </Link>

        {/* Center Navigation Links (Desktop >= 768px) */}
        <nav
          className="hidden md:flex items-center gap-1"
          aria-label="Main Navigation"
        >
          {NAV_LINKS.map((link) => {
            const isActive = checkIsActive(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`whitespace-nowrap px-4 py-1.5 rounded-full transition-all duration-300 font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 ${
                  isActive
                    ? "bg-panel-hover text-foreground shadow-2xs"
                    : "text-muted-fg hover:text-foreground hover:bg-panel-hover/60"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Theme Toggle, Desktop GitHub Action, Mobile Hamburger (< 768px) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title="Toggle theme"
            className="inline-flex items-center justify-center rounded-full p-2 text-muted-fg hover:text-foreground hover:bg-panel-hover transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-4 w-4 text-foreground" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 text-accent" aria-hidden="true" />
            )}
          </button>

          <a
            href={SITE_LINKS.githubRepo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="CodePrism GitHub Repository"
            title="GitHub"
            className="hidden md:inline-flex items-center justify-center rounded-full p-2 text-muted-fg hover:text-foreground hover:bg-panel-hover transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            <svg
              className="h-4 w-4 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          </a>

          {/* Mobile Hamburger Button (< 768px) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileOpen ? "Close Menu" : "Open Menu"}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-floating-nav"
            className="md:hidden inline-flex items-center justify-center rounded-full p-2 text-muted-fg hover:text-foreground hover:bg-panel-hover transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            {isMobileOpen ? (
              <X className="h-5 w-5 text-foreground" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Floating Glass Drawer (< 768px) */}
      {isMobileOpen && (
        <div
          ref={mobileDrawerRef}
          id="mobile-floating-nav"
          className="md:hidden fixed top-[5.5rem] left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-md rounded-2xl border border-border bg-panel/95 dark:border-border/80 backdrop-blur-xl p-3 shadow-xl dark:shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        >
          <nav
            className="flex flex-col gap-1"
            aria-label="Mobile Navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const isActive = checkIsActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 ${
                    isActive
                      ? "bg-panel-hover text-foreground font-semibold"
                      : "text-muted-fg hover:text-foreground hover:bg-panel-hover/60"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <div className="my-1 border-t border-border/60 pt-1">
              <a
                href={SITE_LINKS.githubRepo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-muted-fg hover:text-foreground hover:bg-panel-hover/60 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
              >
                <svg
                  className="h-4 w-4 fill-current shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
                <span>GitHub</span>
              </a>
            </div>
          </nav>
        </div>
      )}

      {/* Reserve vertical space beneath fixed floating pill so page content never sits underneath */}
      <div className="h-24 shrink-0" aria-hidden="true" />
    </>
  );
}
