import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_THEME,
  SUPPORTED_THEMES,
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  initializeTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
} from "./theme.js";

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
  };
}

function createFakeDocument() {
  const attrs = new Map();
  const root = {
    style: {},
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
  };
  return { documentElement: root };
}

describe("application-wide theme utilities and persistence", () => {
  it("normalizes supported themes and falls back to light on invalid input", () => {
    assert.equal(DEFAULT_THEME, "light");
    assert.deepEqual(SUPPORTED_THEMES, ["light", "dark"]);

    assert.equal(normalizeTheme("light"), "light");
    assert.equal(normalizeTheme("dark"), "dark");
    assert.equal(normalizeTheme("  DARK "), "dark");
    assert.equal(normalizeTheme("Light"), "light");

    assert.equal(normalizeTheme("midnight"), "light");
    assert.equal(normalizeTheme(""), "light");
    assert.equal(normalizeTheme(null), "light");
    assert.equal(normalizeTheme(undefined), "light");
    assert.equal(normalizeTheme(123), "light");
  });

  it("initializes default Light theme when no theme is stored", () => {
    const storage = createMemoryStorage();
    const doc = createFakeDocument();

    const active = initializeTheme({ storage, doc });
    assert.equal(active, "light");
    assert.equal(doc.documentElement.getAttribute("data-theme"), "light");
    assert.equal(doc.documentElement.style.colorScheme, "light");
  });

  it("persists Dark and Light selection and restores Dark after reload/reinitialization", () => {
    const storage = createMemoryStorage();
    const firstDoc = createFakeDocument();

    const savedDark = persistTheme("dark", storage);
    applyThemeToDocument(savedDark, firstDoc);

    assert.equal(storage.getItem(THEME_STORAGE_KEY), "dark");
    assert.equal(firstDoc.documentElement.getAttribute("data-theme"), "dark");
    assert.equal(firstDoc.documentElement.style.colorScheme, "dark");

    // Simulate fresh page reload with a new document instance reading from persisted storage
    const reloadedDoc = createFakeDocument();
    const restored = initializeTheme({ storage, doc: reloadedDoc });
    assert.equal(restored, "dark");
    assert.equal(reloadedDoc.documentElement.getAttribute("data-theme"), "dark");
    assert.equal(reloadedDoc.documentElement.style.colorScheme, "dark");

    // Switch back to Light
    const savedLight = persistTheme("light", storage);
    applyThemeToDocument(savedLight, reloadedDoc);
    assert.equal(storage.getItem(THEME_STORAGE_KEY), "light");
    assert.equal(reloadedDoc.documentElement.getAttribute("data-theme"), "light");
    assert.equal(reloadedDoc.documentElement.style.colorScheme, "light");
  });

  it("falls back safely to Light when stored value is invalid or storage throws", () => {
    const invalidStorage = createMemoryStorage({
      [THEME_STORAGE_KEY]: "neon-purple",
    });
    const doc1 = createFakeDocument();
    assert.equal(initializeTheme({ storage: invalidStorage, doc: doc1 }), "light");
    assert.equal(doc1.documentElement.getAttribute("data-theme"), "light");

    const throwingStorage = {
      getItem() {
        throw new Error("SecurityError: storage blocked");
      },
      setItem() {
        throw new Error("SecurityError: storage blocked");
      },
    };
    const doc2 = createFakeDocument();
    assert.equal(readStoredTheme(throwingStorage), "light");
    assert.doesNotThrow(() => persistTheme("dark", throwingStorage));
    assert.equal(initializeTheme({ storage: throwingStorage, doc: doc2 }), "light");
    assert.equal(doc2.documentElement.getAttribute("data-theme"), "light");
  });
});
