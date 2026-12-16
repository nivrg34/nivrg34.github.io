"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemePicker } from "@/components/theme-picker";
import { ToolLinks } from "@/components/tool-links";
import { ToolSearch } from "@/components/tool-search";

export function Header() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    function updateScrollState() {
      setIsScrolled(window.scrollY > 2);
    }

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);
  const showSearch = pathname !== "/" || isScrolled;

  return (
    <header
      className={`sticky top-0 z-30 border-b border-line bg-panel/95 backdrop-blur transition-shadow duration-200 ${
        isScrolled ? "shadow-md" : "shadow-sm"
      }`}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-8 md:grid-cols-[auto_minmax(16rem,1fr)_auto] md:gap-x-6">
        <Link
          className="col-start-1 row-start-1 flex min-h-touch min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-link sm:gap-3"
          href="/"
        >
          <BrandMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
          <span className="sr-only text-base font-bold tracking-tight text-ink sm:not-sr-only sm:truncate sm:text-[17px]">
            Handy <span className="text-accent-link">Tools</span>
          </span>
        </Link>

        {showSearch ? (
          <div className="col-span-3 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1">
            <ToolSearch />
          </div>
        ) : null}

        <div className="col-start-2 row-start-1 flex justify-end md:col-start-3">
          <ThemePicker />
        </div>

        <button
          aria-controls="mobile-tools-menu"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close tools menu" : "Open tools menu"}
          className="col-start-3 row-start-1 flex h-11 w-11 items-center justify-center rounded-control border border-line bg-panel p-0 text-ink shadow-control transition-colors hover:bg-panel-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-link md:hidden"
          onClick={() => setMobileMenuOpen((current) => !current)}
          type="button"
        >
          {mobileMenuOpen ? (
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 20 20"
            >
              <path
                d="m5 5 10 10M15 5 5 15"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 20 20"
            >
              <path
                d="M3 5h14M3 10h14M3 15h14"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            </svg>
          )}
        </button>
      </div>

      <ToolLinks
        mobileMenuOpen={mobileMenuOpen}
        onMobileMenuClose={closeMobileMenu}
      />
    </header>
  );
}
