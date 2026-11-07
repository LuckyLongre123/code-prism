"use client";

import React, { useEffect, useSyncExternalStore, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sun,
  Moon,
  GitFork,
  Menu,
  X,
  Home,
  Info,
  Mail,
  Settings,
} from "lucide-react";
import { useThemeStore } from "@/lib/store/theme-store";

const emptySubscribe = () => () => {};

export function MainNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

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
      if (e.key === "algotrace-theme-store" && e.newValue) {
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

  const navLinks = [
    { label: "Home", href: "/", icon: Home },
    { label: "About", href: "/about", icon: Info },
    { label: "Contact", href: "/contact", icon: Mail },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 h-11 sm:h-12 w-full max-w-full border-b border-border bg-background/95 backdrop-blur transition-colors duration-200">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-3 sm:px-6">
        {/* Left Side: Brand Logo */}
        <Link
          href="/"
          aria-label="AlgoTrace Home"
          className="group flex items-center gap-2 transition-opacity hover:opacity-90 shrink-0"
        >
          <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-background text-accent border border-border shadow-2xs">
            <GitFork className="h-3 w-3 sm:h-3.5 sm:w-3.5 rotate-90" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground select-none">
            Algo<span className="text-accent">Trace</span>
          </span>
        </Link>

        {/* Center / Right Nav Links (Desktop >= sm) */}
        <nav
          className="hidden sm:flex items-center gap-5 md:gap-6"
          aria-label="Main Navigation"
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`text-xs sm:text-sm font-medium transition-colors hover:text-foreground active:scale-95 ${
                  isActive ? "text-accent font-semibold" : "text-muted"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Side: Theme Toggle & Mobile Menu Button */}
        <div className="flex items-center gap-2">
          {/* Desktop Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted transition-all active:scale-95 hover:bg-panel-hover hover:text-foreground shadow-2xs cursor-pointer"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-3.5 w-3.5 text-foreground" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-accent" />
            )}
          </button>

          {/* Mobile Hamburger Menu Button (< sm) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close Menu" : "Open Menu"}
            aria-expanded={mobileMenuOpen}
            className="sm:hidden flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted transition-all active:scale-95 hover:bg-panel-hover hover:text-foreground shadow-2xs cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-3.5 w-3.5 text-foreground" />
            ) : (
              <Menu className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu (< sm) */}
      {mobileMenuOpen && (
        <div
          className="sm:hidden border-b border-border bg-panel px-4 py-3 shadow-xl animate-in slide-in-from-top duration-150"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav
            className="flex flex-col space-y-1"
            aria-label="Mobile Navigation"
          >
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-panel-border/80 text-accent font-semibold"
                      : "text-muted hover:text-foreground hover:bg-panel-hover"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 border-t border-border mt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleTheme();
                }}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-muted hover:text-foreground hover:bg-panel-hover transition-colors cursor-pointer w-full"
              >
                {mounted && theme === "light" ? (
                  <Moon className="h-4 w-4 text-foreground shrink-0" />
                ) : (
                  <Sun className="h-4 w-4 text-accent shrink-0" />
                )}
                <span>
                  {mounted && theme === "light"
                    ? "Switch to Dark Mode"
                    : "Switch to Light Mode"}
                </span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
