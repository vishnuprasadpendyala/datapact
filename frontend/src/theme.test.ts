import { describe, expect, it } from 'vitest';
import { nextTheme, readTheme, saveTheme, THEME_KEY } from './theme.js';

function storage(initial: string | null = null) {
  const values = new Map<string, string>();
  if (initial !== null) values.set(THEME_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe('DataPact appearance preference', () => {
  it('uses the white light theme by default and ignores invalid values', () => {
    for (const value of [null, 'unexpected', 'light', ''])
      expect(readTheme(() => storage(value))).toBe('light');
  });
  it('restores a saved dark selection', () => {
    expect(readTheme(() => storage('dark'))).toBe('dark');
  });
  it('toggles both ways and persists the appearance independently', () => {
    const s = storage();
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('light');
    saveTheme('dark', () => s);
    expect(readTheme(() => s)).toBe('dark');
    saveTheme('light', () => s);
    expect(readTheme(() => s)).toBe('light');
  });
  it('works when browser storage is blocked', () => {
    const blocked = () => {
      throw Error('Storage unavailable');
    };
    expect(readTheme(blocked)).toBe('light');
    expect(() => saveTheme('dark', blocked)).not.toThrow();
  });
});
