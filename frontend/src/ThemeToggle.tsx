import { useLayoutEffect, useState } from 'react';
import { nextTheme, readTheme, saveTheme, type Theme } from './theme.js';

/** Apply the appearance to the root, so all routes share the same preference. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => readTheme(() => window.localStorage));
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme, () => window.localStorage);
  }, [theme]);
  const label = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => setTheme(nextTheme)}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {theme === 'light' ? (
          <path d="M20.7 14.1A8.8 8.8 0 0 1 9.9 3.3 9 9 0 1 0 20.7 14.1Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42" />
          </>
        )}
      </svg>
    </button>
  );
}
