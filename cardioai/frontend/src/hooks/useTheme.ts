import { useEffect } from 'react';

type Theme = 'light';

export function useTheme() {
  const theme: Theme = 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    localStorage.setItem('cardioai_theme', 'light');
  }, []);

  const toggle = () => {};

  return { theme, toggle, isDark: false };
}
