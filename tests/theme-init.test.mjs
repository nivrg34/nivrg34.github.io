import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const themeInitSource = await readFile(
  new URL("../public/theme-init.js", import.meta.url),
  "utf8",
);

function initializeTheme(storedPreference, prefersDark = false) {
  const document = { documentElement: { dataset: {} } };
  const context = {
    document,
    localStorage: { getItem: () => storedPreference },
    window: { matchMedia: () => ({ matches: prefersDark }) },
  };
  vm.runInNewContext(themeInitSource, context);
  return document.documentElement.dataset;
}

test("theme bootstrap defaults to Ocean without a saved preference", () => {
  assert.deepEqual(initializeTheme(null), {
    theme: "ocean",
    themePreference: "ocean",
  });
});

test("theme bootstrap preserves a saved preference", () => {
  assert.deepEqual(initializeTheme("plum"), {
    theme: "plum",
    themePreference: "plum",
  });
});

test("System preference still follows the operating system color scheme", () => {
  assert.deepEqual(initializeTheme("system", true), {
    theme: "midnight",
    themePreference: "system",
  });
});
