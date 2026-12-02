import { useEffect, useState } from 'react';

const ADMIN_THEME_KEY = 'sab_admin_dark_theme_v1';

/**
 * Persisted dark-mode toggle shared across Admin consoles that also
 * synchronizes the outer page header and background classes cleanly.
 */
export function useAdminDarkTheme(defaultDark = true) {
  const [darkTheme, setDarkTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(ADMIN_THEME_KEY);
      return saved === null ? defaultDark : saved === 'true';
    } catch {
      return defaultDark;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_THEME_KEY, String(darkTheme));
    } catch {
      // ignore storage failure
    }
    document.body.classList.toggle('admin-dark-page', darkTheme);
    return () => {
      document.body.classList.remove('admin-dark-page');
    };
  }, [darkTheme]);

  return [darkTheme, setDarkTheme];
}
