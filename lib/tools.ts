import type { Metadata } from "next";
import { sitePath } from "./site-url.ts";

export type Tool = {
  name: string;
  slug: string;
  category: string;
  description: string;
};

export const tools = [
  {
    name: "Nepali Date Converter",
    slug: "bs-ad-converter",
    category: "Date & time",
    description:
      "Convert dates between the Bikram Sambat and Gregorian calendars.",
  },
  {
    name: "QR Code Generator",
    slug: "qr-code-generator",
    category: "Utilities",
    description:
      "Create and download a QR code for text, a link, or other short content.",
  },
  {
    name: "QR Code Scanner",
    slug: "qr-code-scanner",
    category: "Utilities",
    description:
      "Scan a QR code with your camera or an image file and read its contents in your browser.",
  },
  {
    name: "Password Generator",
    slug: "password-generator",
    category: "Security",
    description:
      "Generate a random password locally with adjustable length and character types.",
  },
  {
    name: "Percentage Calculator",
    slug: "percentage-calculator",
    category: "Calculators",
    description:
      "Find a percentage of a value, compare parts, or calculate percentage change.",
  },
  {
    name: "Age Calculator",
    slug: "age-calculator",
    category: "Date & time",
    description:
      "Calculate an exact age in years, months, and days from two dates.",
  },
  {
    name: "Unit Converter",
    slug: "unit-converter",
    category: "Conversion",
    description:
      "Convert common length, mass, volume, and temperature measurements.",
  },
  {
    name: "EMI Calculator",
    slug: "emi-calculator",
    category: "Calculators",
    description:
      "Estimate monthly loan payments, total repayment, and total interest.",
  },
  {
    name: "Date Difference",
    slug: "date-difference",
    category: "Date & time",
    description:
      "Find the calendar and total-day difference between two dates.",
  },
  {
    name: "Image Compressor",
    slug: "image-optimizer",
    category: "Images",
    description:
      "Reduce image file size locally and compare the original with the processed result.",
  },
  {
    name: "Image Resizer",
    slug: "image-resizer",
    category: "Images",
    description:
      "Resize an image to fit maximum dimensions while preserving its aspect ratio.",
  },
  {
    name: "Image Format Converter",
    slug: "image-format-converter",
    category: "Images",
    description:
      "Convert browser-supported images to JPEG, PNG, or WebP on your device.",
  },
  {
    name: "Passport Photo Cropper",
    slug: "passport-photo-cropper",
    category: "Images",
    description:
      "Detect and auto-fit a selected face, remove the photo background, and crop passport photos to popular sizes.",
  },
  {
    name: "Background Remover",
    slug: "background-remover",
    category: "Images",
    description:
      "Remove a person's photo background locally and replace it with transparency, a color, or your own background image.",
  },
  {
    name: "PDF Merger",
    slug: "pdf-merge",
    category: "PDF",
    description:
      "Combine multiple PDF files into one document, in the order you select them.",
  },
  {
    name: "PDF Splitter",
    slug: "pdf-split",
    category: "PDF",
    description:
      "Split a PDF into smaller PDF files by choosing how many pages go in each file.",
  },
  {
    name: "Images to PDF",
    slug: "images-to-pdf",
    category: "PDF",
    description:
      "Turn JPEG and PNG images into a multi-page A4 PDF on your device.",
  },
  {
    name: "PDF Compressor",
    slug: "pdf-compressor",
    category: "PDF",
    description:
      "Re-save a PDF locally and compare file sizes; results vary by document.",
  },
  {
    name: "PDF to Word",
    slug: "pdf-to-word",
    category: "PDF",
    description:
      "Convert PDF text to an editable Word document or preserve page appearance as images.",
  },
  {
    name: "Word to PDF",
    slug: "word-to-pdf",
    category: "PDF",
    description:
      "Convert a Word DOCX document into a PDF locally, with each rendered page preserved as an image.",
  },
  {
    name: "Excel to PDF",
    slug: "excel-to-pdf",
    category: "PDF",
    description:
      "Export Excel worksheet values as printable PDF tables in your browser.",
  },
  {
    name: "PDF to Images",
    slug: "pdf-to-images",
    category: "PDF",
    description:
      "Render PDF pages as downloadable PNG images locally in your browser.",
  },
  {
    name: "PDF Page Rotator",
    slug: "pdf-rotate",
    category: "PDF",
    description:
      "Rotate every page in a PDF clockwise or counterclockwise in your browser.",
  },
] satisfies readonly Tool[];

export function getToolBySlug(slug: string): Tool {
  const tool = tools.find((entry) => entry.slug === slug);
  if (!tool) {
    throw new Error(`No tool found for slug "${slug}".`);
  }
  return tool;
}

export function getToolMetadata(tool: Tool): Metadata {
  const path = sitePath(`/tools/${tool.slug}`);
  const title = `${tool.name} | Handy Tools`;

  return {
    title: tool.name,
    description: tool.description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: tool.description,
      type: "website",
      url: path,
    },
    twitter: {
      card: "summary",
      title,
      description: tool.description,
    },
  };
}

export function filterToolsByQuery(
  registry: readonly Tool[],
  query: string,
): Tool[] {
  const searchTerm = query.trim().toLowerCase();
  return registry.filter(
    (tool) =>
      !searchTerm ||
      [tool.name, tool.category, tool.description].some((value) =>
        value.toLowerCase().includes(searchTerm),
      ),
  );
}
