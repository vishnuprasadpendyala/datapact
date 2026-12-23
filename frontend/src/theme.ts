/** The appearance preference is independent of wallet identity and session data. */
export type Theme = 'light' | 'dark';
export const THEME_KEY = 'datapact.theme';
type ThemeStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function readTheme(getStorage: () => ThemeStorage): Theme {
  // Access to localStorage itself may throw (e.g. restricted browser settings).
  try {
    return getStorage().getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: Theme, getStorage: () => ThemeStorage): void {
  try {
    getStorage().setItem(THEME_KEY, theme);
  } catch {
    // The theme still works for the current page if persistence is unavailable.
  }
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}
