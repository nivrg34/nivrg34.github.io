"use client";

import { useId, useState } from "react";
import { RecentlyUsedTools } from "@/components/recent-tools";
import { ToolCard } from "@/components/tool-card";
import { filterToolsByQuery, type Tool } from "@/lib/tools";

const categoryOrder = [
  "PDF",
  "Images",
  "Calculators",
  "Date & time",
  "Conversion",
  "Security",
  "Utilities",
];

const popularToolSlugs = [
  "pdf-merge",
  "image-optimizer",
  "age-calculator",
  "bs-ad-converter",
];

export function ToolsDirectory({ tools }: { tools: readonly Tool[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const searchId = useId();
  const searchTerm = query.trim().toLowerCase();
  const categories = Array.from(new Set(tools.map((tool) => tool.category))).sort(
    (left, right) => {
      const leftOrder = categoryOrder.indexOf(left);
      const rightOrder = categoryOrder.indexOf(right);
      return (
        (leftOrder < 0 ? categoryOrder.length : leftOrder) -
        (rightOrder < 0 ? categoryOrder.length : rightOrder)
      );
    },
  );
  const popularTools = popularToolSlugs
    .map((slug) => tools.find((tool) => tool.slug === slug))
    .filter((tool): tool is Tool => tool !== undefined);
  const searchedTools = filterToolsByQuery(tools, query);
  const suggestions = query.trim() ? searchedTools.slice(0, 6) : [];
  const showSuggestions = isSearchFocused && Boolean(query.trim());
  const filteredTools =
    activeCategory === "All"
      ? searchedTools
      : searchedTools.filter((tool) => tool.category === activeCategory);

  function clearFilters() {
    setQuery("");
    setActiveCategory("All");
    setActiveSuggestionIndex(-1);
  }

  function chooseSuggestion(tool: Tool) {
    setQuery(tool.name);
    setActiveCategory("All");
    setActiveSuggestionIndex(-1);
    setIsSearchFocused(false);
    window.requestAnimationFrame(() => {
      document.getElementById("tool-grid")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  return (
    <>
      <section className="home-hero relative mt-5 overflow-visible rounded-card border px-5 py-9 sm:mt-7 sm:px-8 sm:py-12 lg:px-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-panel/75 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-accent-link shadow-sm">
            A little help for everyday tasks
          </p>
          <h1 className="text-page-title font-bold leading-tight tracking-[-0.055em] text-ink">
            Everyday tasks,
            <span className="mt-1 block text-accent-link">made easier.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
            Search free tools for documents, images, dates, and calculations.
            No account or upload required.
          </p>

          <label className="relative z-10 mx-auto mt-7 block max-w-2xl text-left">
            <span className="sr-only">Search tools by name, category, or task</span>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
              fill="none"
              viewBox="0 0 20 20"
            >
              <circle
                cx="8.7"
                cy="8.7"
                r="5.7"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="m13 13 4 4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.6"
              />
            </svg>
            <input
              aria-activedescendant={
                showSuggestions && activeSuggestionIndex >= 0
                  ? `${searchId}-suggestion-${suggestions[activeSuggestionIndex].slug}`
                  : undefined
              }
              aria-autocomplete="list"
              aria-controls={`${searchId}-suggestions`}
              aria-expanded={showSuggestions}
              className="ui-search home-search"
              onBlur={() => {
                window.setTimeout(() => setIsSearchFocused(false), 100);
              }}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setActiveSuggestionIndex(-1);
                setIsSearchFocused(true);
              }}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={(event) => {
                if (!showSuggestions) {
                  if (event.key === "Escape") setIsSearchFocused(false);
                  return;
                }
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveSuggestionIndex((index) =>
                    Math.min(index + 1, suggestions.length - 1),
                  );
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveSuggestionIndex((index) => Math.max(index - 1, 0));
                } else if (
                  event.key === "Enter" &&
                  suggestions.length > 0
                ) {
                  event.preventDefault();
                  chooseSuggestion(
                    suggestions[
                      activeSuggestionIndex >= 0 ? activeSuggestionIndex : 0
                    ],
                  );
                } else if (event.key === "Escape") {
                  setIsSearchFocused(false);
                  setActiveSuggestionIndex(-1);
                }
              }}
              placeholder="What do you need to do?"
              role="combobox"
              type="search"
              value={query}
            />
            {showSuggestions ? (
              suggestions.length ? (
                <ul
                  className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-card border border-line bg-panel p-1.5 text-left shadow-xl"
                  id={`${searchId}-suggestions`}
                  role="listbox"
                >
                  {suggestions.map((tool, index) => (
                    <li
                      aria-selected={index === activeSuggestionIndex}
                      className={`flex min-h-touch cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm ${
                        index === activeSuggestionIndex
                          ? "bg-accent-soft text-accent-link"
                          : "text-ink-muted hover:bg-panel-soft hover:text-ink"
                      }`}
                      id={`${searchId}-suggestion-${tool.slug}`}
                      key={tool.slug}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActiveSuggestionIndex(index)}
                      onClick={() => chooseSuggestion(tool)}
                      role="option"
                    >
                      <span className="min-w-0 truncate font-medium">
                        {tool.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-soft">
                        {tool.category}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p
                  className="absolute left-0 right-0 top-full z-50 mt-2 rounded-card border border-line bg-panel px-4 py-3 text-sm text-ink-muted shadow-xl"
                  id={`${searchId}-suggestions`}
                  role="status"
                >
                  No tools match “{query.trim()}”.
                </p>
              )
            ) : null}
          </label>

          <ul
            aria-label="Service promises"
            className="mt-5 flex flex-wrap items-center justify-center gap-2"
          >
            {["Free", "No signup", "Files never leave your browser"].map(
              (badge) => (
                <li
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-panel/80 px-3.5 py-2 text-sm font-semibold text-ink-muted"
                  key={badge}
                >
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-accent-link"
                    fill="none"
                    viewBox="0 0 20 20"
                  >
                    <path
                      d="m4.5 10 3.2 3.2L15.5 5.5"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                    />
                  </svg>
                  {badge}
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      <div className="space-y-10 py-10 sm:py-12">
        <section aria-labelledby="popular-tools-heading">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-accent-link">
            A good place to start
          </p>
          <h2
            className="mt-2 text-2xl font-bold tracking-tight text-ink"
            id="popular-tools-heading"
          >
            Popular tools
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>

        <RecentlyUsedTools />
      </div>

      <section
        className="scroll-mt-32 pb-16 pt-3 sm:pb-20 sm:pt-5"
        id="tools"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
              Browse the collection
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.04em] text-ink sm:text-4xl">
              What can we help with?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
              Pick a tool, add your file or details, and get a result in seconds.
            </p>
          </div>
          <p
            aria-live="polite"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-2 text-sm font-medium text-ink-muted shadow-sm"
          >
            <span className="h-2 w-2 rounded-full bg-accent" />
            {filteredTools.length}{" "}
            {filteredTools.length === 1 ? "tool" : "tools"}
            {searchTerm || activeCategory !== "All" ? " found" : " available"}
          </p>
        </div>

        <div
          aria-label="Filter tools by category"
          className="tool-links-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2"
          role="group"
        >
          {["All", ...categories].map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                aria-pressed={isActive}
                className={`min-h-touch shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                  isActive
                    ? "border-accent bg-accent text-white shadow-sm"
                    : "border-line bg-panel text-ink-muted hover:border-accent-border hover:bg-accent-soft hover:text-accent-link"
                }`}
                key={category}
                onClick={() => setActiveCategory(category)}
                type="button"
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="mt-6 scroll-mt-32" id="tool-grid">
          {filteredTools.length === 0 ? (
            <div className="rounded-card border border-dashed border-line bg-panel/70 px-6 py-12 text-center">
              <p className="text-base font-semibold text-ink">
                No matches just yet
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Try another search or choose a different category.
              </p>
              <button
                className="mt-4 rounded-control px-3 py-2 text-sm font-semibold text-accent-link hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-link"
                onClick={clearFilters}
                type="button"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
