import { useCallback, useEffect, useMemo, useState } from "react";
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
} from "../utils/theme.js";
import { ThemeContext } from "./themeContext.js";

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStoredTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key && event.key !== THEME_STORAGE_KEY) {
        return;
      }
      const nextTheme = readStoredTheme();
      applyThemeToDocument(nextTheme);
      setThemeState(nextTheme);
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setTheme = useCallback((nextTheme) => {
    const normalized = normalizeTheme(nextTheme);
    persistTheme(normalized);
    applyThemeToDocument(normalized);
    setThemeState(normalized);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((previous) => {
      const normalized = previous === "dark" ? "light" : "dark";
      persistTheme(normalized);
      applyThemeToDocument(normalized);
      return normalized;
    });
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export default ThemeProvider;
