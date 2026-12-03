import { createContext, useContext } from "react";
import { DEFAULT_THEME } from "../utils/theme.js";

export const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}
