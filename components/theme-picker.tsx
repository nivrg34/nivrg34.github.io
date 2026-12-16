"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const themes = [
  "ocean",
  "system",
  "sage",
  "midnight",
  "plum",
  "black",
  "white",
] as const;
type Theme = (typeof themes)[number];
const storageKey = "handy-tools-theme";
let activeTheme: Theme = "ocean";
const subscribers = new Set<() => void>();

const themeLabels: Record<Theme, string> = {
  system: "System",
  sage: "Sage",
  midnight: "Midnight",
  ocean: "Ocean",
  plum: "Plum",
  black: "Black",
  white: "White",
};

function isTheme(value: string | null): value is Theme {
  return themes.some((theme) => theme === value);
}

function getThemeSnapshot(): Theme {
  return activeTheme;
}

function getServerThemeSnapshot(): Theme {
  return "ocean";
}

function subscribeToTheme(subscriber: () => void) {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

function notifyThemeSubscribers() {
  for (const subscriber of subscribers) subscriber();
}

function applyTheme(theme: Theme) {
  const effectiveTheme =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "midnight"
        : "sage"
      : theme;
  document.documentElement.dataset.theme = effectiveTheme;
  document.documentElement.dataset.themePreference = theme;
}

function syncThemeFromStorage() {
  try {
    const storedTheme = window.localStorage.getItem(storageKey);
    activeTheme = isTheme(storedTheme) ? storedTheme : "ocean";
  } catch (error) {
    console.error("Could not read the saved color theme.", error);
  }
  applyTheme(activeTheme);
  notifyThemeSubscribers();
}

function setActiveTheme(theme: Theme) {
  activeTheme = theme;
  applyTheme(theme);
  notifyThemeSubscribers();
}

export function ThemePicker() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const [notice, setNotice] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    syncThemeFromStorage();
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) {
        syncThemeFromStorage();
      }
    };
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const handleColorSchemeChange = () => {
      if (activeTheme === "system") applyTheme("system");
    };
    window.addEventListener("storage", handleStorageChange);
    colorScheme.addEventListener("change", handleColorSchemeChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      colorScheme.removeEventListener("change", handleColorSchemeChange);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !pickerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function changeTheme(nextTheme: Theme) {
    setActiveTheme(nextTheme);
    setIsOpen(false);
    setNotice("");
    try {
      window.localStorage.setItem(storageKey, nextTheme);
    } catch {
      setNotice("Theme changed, but this browser could not save the choice.");
    }
  }

  return (
    <div className="relative" ref={pickerRef}>
      <button
        aria-controls="theme-options"
        aria-expanded={isOpen}
        aria-label={`Display theme: ${themeLabels[theme]}`}
        className="inline-flex min-h-touch min-w-32 items-center gap-2 rounded-control border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:border-accent-border hover:bg-panel-soft hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-link"
        onClick={() => setIsOpen((open) => !open)}
        ref={triggerRef}
        type="button"
      >
        <span
          aria-hidden="true"
          className="theme-swatch ring-2 ring-accent-border ring-offset-2 ring-offset-panel"
          data-theme-swatch={theme}
        />
        <span>{themeLabels[theme]}</span>
        <svg
          aria-hidden="true"
          className={`ml-auto h-4 w-4 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 20 20"
        >
          <path
            d="m5 7.5 5 5 5-5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.7"
          />
        </svg>
      </button>
      {isOpen ? (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-2xl border border-line bg-panel p-1.5 shadow-xl"
          id="theme-options"
        >
          {themes
            .filter((option) => option !== theme)
            .map((option) => (
              <button
                className="flex min-h-touch w-full items-center gap-3 rounded-control px-2.5 py-2 text-left text-sm text-ink-muted transition-colors hover:bg-panel-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-link"
                key={option}
                onClick={() => changeTheme(option)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="theme-swatch"
                  data-theme-swatch={option}
                />
                <span>{themeLabels[option]}</span>
              </button>
            ))}
        </div>
      ) : null}
      {notice ? (
        <span
          aria-live="polite"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-line bg-panel p-3 text-xs font-medium text-ink-muted shadow-lg"
          role="status"
        >
          {notice}
        </span>
      ) : null}
    </div>
  );
}
