import React from 'react';
import { createContext, useContext, useMemo } from "react";

const ThemeContext = createContext({
  theme: "light",
  isDark: false,
  dataTheme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  systemTheme: "light",
});

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const value = useMemo(
    () => ({
      theme: "light",
      isDark: false,
      dataTheme: "light",
      toggleTheme: () => {},
      setTheme: () => {},
      systemTheme: "light",
    }),
    []
  );

  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.style.colorScheme = "light";
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeContext;
