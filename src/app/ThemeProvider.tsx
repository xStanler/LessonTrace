import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  applyTheme,
  DARK_SCHEME_QUERY,
  readThemePreference,
  saveThemePreference,
  ThemeContext,
  type ThemeEnvironment,
  type ThemePreference,
} from './theme'

/**
 * Holds the visitor's theme preference and keeps `<html>` in line with it,
 * following the system setting live while the preference is "system".
 */
export function ThemeProvider({
  environment,
  children,
}: {
  environment: ThemeEnvironment
  children: ReactNode
}) {
  const [preference, setPreference] = useState(() =>
    readThemePreference(environment.storage),
  )
  const systemDark = useSyncExternalStore(
    (onChange) => {
      const query = environment.matchMedia(DARK_SCHEME_QUERY)
      query.addEventListener('change', onChange)
      return () => {
        query.removeEventListener('change', onChange)
      }
    },
    () => environment.matchMedia(DARK_SCHEME_QUERY).matches,
  )
  const dark = preference === 'dark' || (preference === 'system' && systemDark)

  useEffect(() => {
    applyTheme(dark)
  }, [dark])

  function choose(next: ThemePreference) {
    saveThemePreference(environment.storage, next)
    setPreference(next)
  }

  return (
    <ThemeContext value={{ preference, setPreference: choose }}>
      {children}
    </ThemeContext>
  )
}
