import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ViewTransition } from "react";
import Script from "next/script";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { basePath, siteUrl } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "Handy Tools",
    template: "%s | Handy Tools",
  },
  description: "Simple, useful tools for everyday tasks.",
  openGraph: {
    type: "website",
    siteName: "Handy Tools",
    title: "Handy Tools",
    description: "Simple, useful tools for everyday tasks.",
  },
  twitter: { card: "summary" },
  robots: { index: true, follow: true },
  verification: {
    google: "JTMJkz2VMS0N6rhYjHpKWMBkINF0LHEnG5LjDQqi4F0",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-theme="ocean"
      data-theme-preference="ocean"
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-canvas text-ink">
        <a
          className="skip-link fixed left-3 top-3 z-[100] -translate-y-20 rounded-control bg-accent px-4 py-3 font-semibold text-white shadow-lg focus-visible:translate-y-0"
          href="#main-content"
        >
          Skip to main content
        </a>
        <Header />
        <main className="flex-1" id="main-content" tabIndex={-1}>
          <ViewTransition default="fade" enter="page-enter" exit="page-exit">
            {children}
          </ViewTransition>
        </main>
        <Footer />
        <Script src={`${basePath}/theme-init.js`} strategy="beforeInteractive" />
      </body>
    </html>
  );
}
