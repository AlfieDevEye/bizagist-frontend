import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);
const THEME_STORAGE_KEY = 'bizagist-theme';
const THEME_COLORS = {
  light: '#F3EEE3',
  dark: '#0D0D26',
};

function readSavedTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
  } catch {
    return null;
  }
}

function readSystemTheme() {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = THEME_COLORS[theme];
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readSavedTheme() || readSystemTheme());
  const [followsSystem, setFollowsSystem] = useState(() => readSavedTheme() === null);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!followsSystem) return undefined;

    let preference;
    try {
      preference = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return undefined;
    }

    const handleChange = (event) => setThemeState(event.matches ? 'dark' : 'light');
    if (preference.addEventListener) {
      preference.addEventListener('change', handleChange);
      return () => preference.removeEventListener('change', handleChange);
    }

    preference.addListener(handleChange);
    return () => preference.removeListener(handleChange);
  }, [followsSystem]);

  const setTheme = useCallback((nextTheme) => {
    setThemeState(nextTheme);
    setFollowsSystem(false);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The selected theme remains active for this session when storage is unavailable.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used within ThemeProvider.');
  return value;
}
