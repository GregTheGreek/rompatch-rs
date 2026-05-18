// Theme + accent state.
//
// Theme: 'light' | 'dark' | 'auto'.
//   - 'light' / 'dark' set <html data-theme="..."> directly.
//   - 'auto' resolves via `prefers-color-scheme` and re-evaluates when the
//     system pref changes.
// Accent: 'amber' | 'sage' | 'coral' | 'indigo'. Sets <html data-accent="...">.
//
// Both persist to localStorage. The pre-paint resolver in `index.html`
// mirrors this logic so the first paint matches.

import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'auto';
export type Accent = 'amber' | 'sage' | 'coral' | 'indigo';

const THEME_KEY = 'rom.theme';
const ACCENT_KEY = 'rom.accent';

const THEMES: Theme[] = ['light', 'dark', 'auto'];
const ACCENTS: Accent[] = ['amber', 'sage', 'coral', 'indigo'];

function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v && (THEMES as string[]).includes(v)) return v as Theme;
  } catch {
    /* localStorage may be disabled */
  }
  return 'auto';
}

function readAccent(): Accent {
  try {
    const v = localStorage.getItem(ACCENT_KEY);
    if (v && (ACCENTS as string[]).includes(v)) return v as Accent;
  } catch {
    /* localStorage may be disabled */
  }
  return 'amber';
}

function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'light' || theme === 'dark') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readTheme);

  useEffect(() => {
    const root = document.documentElement;
    const resolved = resolveTheme(theme);
    root.setAttribute('data-theme', resolved);

    if (theme !== 'auto') return;

    // Track system pref while in auto mode.
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      root.setAttribute('data-theme', mq.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (next: Theme) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* localStorage may be disabled */
    }
    setThemeState(next);
  };

  return { theme, setTheme };
}

export function useAccent() {
  const [accent, setAccentState] = useState<Accent>(readAccent);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
  }, [accent]);

  const setAccent = (next: Accent) => {
    try {
      localStorage.setItem(ACCENT_KEY, next);
    } catch {
      /* localStorage may be disabled */
    }
    setAccentState(next);
  };

  return { accent, setAccent };
}

// Display-only metadata for the eventual Preferences picker.
export const ACCENT_HEX: Record<Accent, string> = {
  amber: '#d4a256',
  sage: '#7da590',
  coral: '#d97757',
  indigo: '#8a8fd0',
};
