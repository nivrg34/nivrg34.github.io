import type { Metadata } from "next";
import { ToolsDirectory } from "@/components/tools-directory";
import { absoluteSiteUrl } from "@/lib/site-url";
import { tools } from "@/lib/tools";

const homeTitle = "Handy Tools - Free Online PDF, Image & Calculator Tools";
const homeDescription =
  "Free online PDF converters, image tools, and everyday calculators. Convert Word, Excel, and PDF files in your browser; your files stay on your device.";

const websiteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Handy Tools",
  alternateName: "HandyTools",
  url: absoluteSiteUrl("/"),
  description: homeDescription,
  inLanguage: "en",
};

export const metadata: Metadata = {
  title: homeTitle,
  description: homeDescription,
  alternates: { canonical: absoluteSiteUrl("/") },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    type: "website",
    url: absoluteSiteUrl("/"),
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <ToolsDirectory tools={tools} />
      </div>
    </>
  );
}
