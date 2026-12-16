import assert from "node:assert/strict";
import test from "node:test";
import {
  filterToolsByQuery,
  getToolMetadata,
  tools,
} from "../lib/tools.ts";
import { sitePath } from "../lib/site-url.ts";

test("tool search matches names, categories, and descriptions", () => {
  assert.deepEqual(
    filterToolsByQuery(tools, "  pErCeNtAgE "),
    tools.filter((tool) => tool.slug === "percentage-calculator"),
  );
  assert.deepEqual(
    filterToolsByQuery(tools, "security"),
    tools.filter((tool) => tool.slug === "password-generator"),
  );
  assert.deepEqual(
    filterToolsByQuery(tools, "multi-page A4"),
    tools.filter((tool) => tool.slug === "images-to-pdf"),
  );
  assert.deepEqual(
    filterToolsByQuery(tools, "QR code scanner"),
    tools.filter((tool) => tool.slug === "qr-code-scanner"),
  );
});

test("tool search keeps all tools for an empty query and none for no match", () => {
  assert.deepEqual(filterToolsByQuery(tools, "  "), tools);
  assert.deepEqual(filterToolsByQuery(tools, "no matching utility"), []);
});

test("tool metadata uses a unique extensionless canonical URL", () => {
  const tool = tools.find((entry) => entry.slug === "pdf-merge");
  assert.ok(tool);

  const metadata = getToolMetadata(tool);
  assert.equal(metadata.title, tool.name);
  assert.equal(metadata.description, tool.description);
  assert.equal(metadata.alternates.canonical, "/tools/pdf-merge");
  assert.equal(metadata.openGraph.url, "/tools/pdf-merge");
});

test("GitHub Pages tool metadata uses trailing-slash canonical URLs", () => {
  const tool = tools.find((entry) => entry.slug === "pdf-merge");
  assert.ok(tool);
  const previousValue = process.env.GITHUB_PAGES;
  process.env.GITHUB_PAGES = "true";

  try {
    const metadata = getToolMetadata(tool);
    assert.equal(metadata.alternates.canonical, "/tools/pdf-merge/");
    assert.equal(metadata.openGraph.url, "/tools/pdf-merge/");
    assert.equal(sitePath("/sitemap.xml"), "/sitemap.xml");
  } finally {
    if (previousValue === undefined) {
      delete process.env.GITHUB_PAGES;
    } else {
      process.env.GITHUB_PAGES = previousValue;
    }
  }
});
