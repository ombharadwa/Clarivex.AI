import React, { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: true,
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('clarivex_theme');
    return saved !== 'light';
  });

  useEffect(() => {
    // The pre-paint script in index.html sets `.light` on <html>; mirror it on
    // <body> so both the CSS variables and the class agree.
    document.documentElement.classList.toggle('light', !isDark);
    document.body.classList.toggle('light', !isDark);
    localStorage.setItem('clarivex_theme', isDark ? 'dark' : 'light');
    localStorage.setItem('clarivex_workspace_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
