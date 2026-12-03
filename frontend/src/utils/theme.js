export const THEME_STORAGE_KEY = "prepai_theme";
export const DEFAULT_THEME = "light";
export const SUPPORTED_THEMES = Object.freeze(["light", "dark"]);

export function normalizeTheme(value) {
  if (typeof value !== "string") {
    return DEFAULT_THEME;
  }

  const normalized = value.trim().toLowerCase();
  return SUPPORTED_THEMES.includes(normalized) ? normalized : DEFAULT_THEME;
}

function getSafeLocalStorage(explicitStorage) {
  if (explicitStorage !== undefined) {
    return explicitStorage;
  }
  try {
    return typeof window !== "undefined" && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    return null;
  }
}

function getSafeDocument(explicitDoc) {
  if (explicitDoc !== undefined) {
    return explicitDoc;
  }
  return typeof document !== "undefined" ? document : null;
}

export function readStoredTheme(storage) {
  const targetStorage = getSafeLocalStorage(storage);
  if (!targetStorage || typeof targetStorage.getItem !== "function") {
    return DEFAULT_THEME;
  }

  try {
    return normalizeTheme(targetStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

export function persistTheme(theme, storage) {
  const normalized = normalizeTheme(theme);
  const targetStorage = getSafeLocalStorage(storage);
  if (!targetStorage || typeof targetStorage.setItem !== "function") {
    return normalized;
  }

  try {
    targetStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage write errors (e.g. private browsing / disabled storage).
  }
  return normalized;
}

export function applyThemeToDocument(theme, doc) {
  const normalized = normalizeTheme(theme);
  const targetDoc = getSafeDocument(doc);
  const root = targetDoc?.documentElement;

  if (root) {
    if (typeof root.setAttribute === "function") {
      root.setAttribute("data-theme", normalized);
    }
    if (root.style) {
      root.style.colorScheme = normalized;
    }
  }

  return normalized;
}

export function initializeTheme({ storage, doc } = {}) {
  const resolved = readStoredTheme(storage);
  return applyThemeToDocument(resolved, doc);
}
