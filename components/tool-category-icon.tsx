import type { ReactNode } from "react";

type ToolCategoryIconProps = {
  category: string;
  className?: string;
  toolSlug?: string;
};

type CategoryColors = {
  icon: string;
  badge: string;
};

const categoryColors: Record<string, CategoryColors> = {
  "Date & time": {
    icon: "bg-amber-100 text-amber-800",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  Calculators: {
    icon: "bg-emerald-100 text-emerald-800",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  Conversion: {
    icon: "bg-teal-100 text-teal-800",
    badge: "border-teal-200 bg-teal-50 text-teal-800",
  },
  Images: {
    icon: "bg-sky-100 text-sky-800",
    badge: "border-sky-200 bg-sky-50 text-sky-800",
  },
  PDF: {
    icon: "bg-rose-100 text-rose-800",
    badge: "border-rose-200 bg-rose-50 text-rose-800",
  },
  Security: {
    icon: "bg-violet-100 text-violet-800",
    badge: "border-violet-200 bg-violet-50 text-violet-800",
  },
  Utilities: {
    icon: "bg-orange-100 text-orange-800",
    badge: "border-orange-200 bg-orange-50 text-orange-800",
  },
};

const defaultCategoryColors: CategoryColors = {
  icon: "bg-indigo-100 text-indigo-800",
  badge: "border-indigo-200 bg-indigo-50 text-indigo-800",
};

const toolIcons: Record<string, ReactNode> = {
  "bs-ad-converter": (
    <>
      <rect height="16" rx="2" width="17" x="3.5" y="5" />
      <path d="M8 3v4m8-4v4M3.5 9h17M7 13h3m-3 4h3m4-4h3m-3 4h3" />
    </>
  ),
  "qr-code-generator": (
    <>
      <path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7z" />
      <path d="M6 6h2v2H6zm10 0h2v2h-2zm-10 10h2v2H6zm8-2.5h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z" />
    </>
  ),
  "qr-code-scanner": (
    <>
      <path d="M8 3.5h-4v4m12-4h4v4m0 9v4h-4m-8 0h-4v-4M7 12h10" />
      <path d="M8 9h2v2H8zm6 4h2v2h-2zm-6 3h2v2H8z" />
    </>
  ),
  "password-generator": (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="m11 15 8.5 5.5m-3.5-2.3 1.8-2.7m-4.1.1 1.8-2.7" />
    </>
  ),
  "percentage-calculator": (
    <>
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="17" r="2.5" />
      <path d="m18.5 5.5-13 13" />
    </>
  ),
  "age-calculator": (
    <>
      <path d="M5 20h14v-5H5zM7 15V9h10v6m-5-6V5m-2 0h4" />
      <path d="M8 17h.01m4 0h.01m4 0h.01" />
    </>
  ),
  "unit-converter": (
    <>
      <path d="M4 8h15l-3-3m4 11H5l3 3" />
      <path d="M7 6v4m4-4v4m6 4v4m-4-4v4" />
    </>
  ),
  "emi-calculator": (
    <>
      <rect height="18" rx="2" width="14" x="5" y="3" />
      <path d="M8 6h8v3H8zm0 6h.01m4 0h.01m4 0h.01m-8 4h.01m4 0h.01m4 0h.01" />
    </>
  ),
  "date-difference": (
    <>
      <rect height="14" rx="2" width="10" x="2.5" y="5" />
      <rect height="12" rx="2" width="10" x="11.5" y="7" />
      <path d="M6 3v4m4-4v4m5 0v4m4-4v4M6 12h3m5 2h3" />
    </>
  ),
  "image-optimizer": (
    <>
      <rect height="15" rx="2" width="18" x="3" y="4.5" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 5-4 3 2 3.5-4 4.5 5M3 2v3m0-3h3m15 0v3m0-3h-3" />
    </>
  ),
  "image-resizer": (
    <>
      <rect height="14" rx="2" width="18" x="3" y="5" />
      <circle cx="8" cy="9.5" r="1.5" />
      <path d="m4 17 5-4 3 2 3-4 5 6M2 7V4h3m17 13v3h-3" />
    </>
  ),
  "image-format-converter": (
    <>
      <rect height="14" rx="2" width="15" x="3" y="5" />
      <circle cx="8" cy="9.5" r="1.5" />
      <path d="m4 17 4-3 3 2 3-4 3 3M19 7h3m-2-2 2 2-2 2m1 6h-3m2-2-2 2 2 2" />
    </>
  ),
  "passport-photo-cropper": (
    <>
      <path d="M8 3.5H4v4m12-4h4v4m0 9v4h-4m-8 0H4v-4" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.5 19c.8-2.2 2.7-3.5 5.5-3.5s4.7 1.3 5.5 3.5" />
    </>
  ),
  "background-remover": (
    <>
      <rect height="16" rx="2" width="19" x="2.5" y="4" />
      <circle cx="8" cy="9" r="1.5" />
      <path d="m3.5 17 5-4 3 2 3.5-5 5 6M14 4v16" />
    </>
  ),
  "pdf-merge": (
    <>
      <path d="M7 3.5h7l4 4v12H7a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4M8 14h6m-3-3v6m7-3h2" />
    </>
  ),
  "pdf-split": (
    <>
      <path d="M7 3.5h7l4 4v12H7a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4M8 12h3m2 0h3m-4-2v4" />
      <path d="m9 17-2 2m8-2 2 2" />
    </>
  ),
  "images-to-pdf": (
    <>
      <rect height="11" rx="1.5" width="12" x="2.5" y="4" />
      <circle cx="6.5" cy="7.5" r="1" />
      <path d="m3.5 13 3.5-3 2.5 2 2-2m-2 5h7m-3-3 3 3-3 3m5-13h2v15h-9" />
    </>
  ),
  "pdf-compressor": (
    <>
      <path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4M9 11v5m0 0-2-2m2 2 2-2m4-3v5m0 0-2-2m2 2 2-2" />
    </>
  ),
  "pdf-to-word": (
    <>
      <path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4" />
      <text fill="currentColor" fontSize="7" fontWeight="700" stroke="none" textAnchor="middle" x="12" y="16">
        W
      </text>
    </>
  ),
  "word-to-pdf": (
    <>
      <rect height="15" rx="2" width="17" x="3.5" y="4.5" />
      <text fill="currentColor" fontSize="8" fontWeight="700" stroke="none" textAnchor="middle" x="9" y="15">
        W
      </text>
      <path d="M14 12h4m-2-2 2 2-2 2" />
    </>
  ),
  "excel-to-pdf": (
    <>
      <path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4M8 11h7m-7 3h7m-7 3h7M11 10v8m4-8v8" />
    </>
  ),
  "pdf-to-images": (
    <>
      <path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4" />
      <rect height="6" rx="1" width="8" x="8" y="12" />
      <circle cx="10.5" cy="14" r=".7" />
      <path d="m8.5 17 2-1.5 1.5 1 1.5-2 2 2.5" />
    </>
  ),
  "pdf-rotate": (
    <>
      <path d="M7 3.5h7l4 4v12H7a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2Z" />
      <path d="M14 3.5v4h4m-7 4a4 4 0 1 1-3 6m0 0v-3m0 3h3" />
    </>
  ),
};

export function getToolCategoryBadgeClassName(category: string): string {
  return categoryColors[category]?.badge ?? defaultCategoryColors.badge;
}

export function ToolCategoryIcon({
  category,
  className = "h-12 w-12",
  toolSlug,
}: ToolCategoryIconProps) {
  const toolIcon = toolSlug ? toolIcons[toolSlug] : undefined;

  return (
    <span
      aria-hidden="true"
      className={`theme-category-icon inline-flex shrink-0 items-center justify-center rounded-2xl ${categoryColors[category]?.icon ?? defaultCategoryColors.icon} ${className}`}
    >
      <svg
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
        viewBox="0 0 24 24"
      >
        {toolIcon ??
        (category === "Date & time" ? (
          <>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7v5l3.5 2" />
          </>
        ) : category === "Calculators" ? (
          <>
            <rect height="17" rx="2.5" width="14" x="5" y="3.5" />
            <path d="M8.5 7h7m-7 5h.01m3.5 0h.01m3.5 0h.01m-7 4h.01m3.5 0h.01m3.5 0h.01" />
          </>
        ) : category === "Conversion" ? (
          <>
            <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />
          </>
        ) : category === "Images" ? (
          <>
            <rect height="16" rx="2.5" width="19" x="2.5" y="4" />
            <circle cx="8" cy="9" r="1.5" />
            <path d="m3.5 17 5-4 3.5 3 3.5-5 5 6" />
          </>
        ) : category === "PDF" ? (
          <>
            <path d="M7 3.5h7l5 5v12H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
            <path d="M14 3.5v5h5M8 15h8m-8 3h6" />
          </>
        ) : category === "Security" ? (
          <>
            <path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" />
            <path d="m9 12 2 2 4-4" />
          </>
        ) : (
          <>
            <path d="m12 3 1.9 5.2L19 10l-5.1 1.8L12 17l-1.9-5.2L5 10l5.1-1.8L12 3Z" />
            <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
          </>
        ))}
      </svg>
    </span>
  );
}
