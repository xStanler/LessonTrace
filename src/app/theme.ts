import { createContext, use } from 'react'

/**
 * The visitor's light/dark choice. A per-browser display preference kept in
 * localStorage, deliberately outside the DataSource: it is not demo data, so
 * resetting the demo leaves it alone.
 */
export type ThemePreference = 'light' | 'dark' | 'system'

export const themePreferences: readonly ThemePreference[] = [
  'light',
  'dark',
  'system',
]

/**
 * localStorage key for the preference. The inline script in `index.html`
 * reads the same key to apply the theme before React renders.
 */
export const THEME_STORAGE_KEY = 'lessontrace-theme'

export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

/** The part of a `MediaQueryList` the theme uses. */
export interface ColourSchemeQuery {
  readonly matches: boolean
  addEventListener(type: 'change', listener: () => void): void
  removeEventListener(type: 'change', listener: () => void): void
}

/** What the theme needs from the browser; tests pass in-memory stand-ins. */
export interface ThemeEnvironment {
  storage: Pick<Storage, 'getItem' | 'setItem'>
  matchMedia: (query: string) => ColourSchemeQuery
}

export function createBrowserThemeEnvironment(): ThemeEnvironment {
  return {
    storage: localStorage,
    matchMedia: (query) => window.matchMedia(query),
  }
}

export function readThemePreference(
  storage: ThemeEnvironment['storage'],
): ThemePreference {
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY)
    return themePreferences.find((preference) => preference === saved) ?? 'system'
  } catch {
    return 'system'
  }
}

export function saveThemePreference(
  storage: ThemeEnvironment['storage'],
  preference: ThemePreference,
): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Storage blocked: the choice still applies until the next reload.
  }
}

/** Puts the resolved theme on `<html>`, where the `dark:` variant looks. */
export function applyTheme(dark: boolean): void {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

export interface ThemeState {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

export const ThemeContext = createContext<ThemeState | null>(null)

/** The visitor's theme preference and a way to change it. */
export function useTheme(): ThemeState {
  const theme = use(ThemeContext)
  if (theme === null) throw new Error('useTheme must be used inside the App')
  return theme
}
