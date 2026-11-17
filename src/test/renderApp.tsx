import { act, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import type { ThemeEnvironment } from '@/app/theme'
import { createFakeClock } from '@/data-source/clock'
import { createMockDataSource } from '@/data-source/mock/createMockDataSource'
import { createMemoryPersistence, type Persistence } from '@/data-source/persistence'
import type { SeedSource } from '@/data-source/seed'

type ThemeStorage = ThemeEnvironment['storage']

/** In-memory stand-in for the browser's localStorage theme preference. */
export function createMemoryThemeStorage(): ThemeStorage {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value)
    },
  }
}

/** A controllable `prefers-color-scheme` (jsdom has no matchMedia). */
function createFakeColourScheme(prefersDark: boolean) {
  const listeners = new Set<() => void>()
  let dark = prefersDark
  const matchMedia: ThemeEnvironment['matchMedia'] = (query) => ({
    get matches() {
      return query === '(prefers-color-scheme: dark)' ? dark : false
    },
    addEventListener: (_type, listener) => {
      listeners.add(listener)
    },
    removeEventListener: (_type, listener) => {
      listeners.delete(listener)
    },
  })
  return {
    matchMedia,
    /** Simulates the visitor changing their device's light/dark setting. */
    setPrefersDark(value: boolean) {
      act(() => {
        dark = value
        for (const listener of listeners) listener()
      })
    },
  }
}

/**
 * Renders the full app (router included) over an in-memory mock DataSource
 * and a fake clock, starting at `route`. Pass a small `seed` built with
 * `@/data-source/contract/fixtures`, or `createDemoSeed(now)` for the demo
 * data. Without one the app starts empty. The demo data (including who is
 * logged in) is kept in `persistence` and the theme preference in
 * `themeStorage`: pass the same ones to simulate a reload. The system colour
 * scheme starts as `prefersDark`.
 */
export function renderApp({
  route = '/',
  now = '2026-03-02T09:00:00.000Z',
  seed,
  persistence = createMemoryPersistence(),
  themeStorage = createMemoryThemeStorage(),
  prefersDark = false,
}: {
  route?: string
  now?: string
  seed?: SeedSource
  persistence?: Persistence
  themeStorage?: ThemeStorage
  prefersDark?: boolean
} = {}) {
  // A fresh page load: nothing has set the theme on <html> yet.
  document.documentElement.className = ''
  document.documentElement.removeAttribute('style')

  const clock = createFakeClock(now)
  const dataSource = createMockDataSource({
    persistence,
    clock,
    seed,
  })
  const router = createMemoryRouter(routes, { initialEntries: [route] })
  const colourScheme = createFakeColourScheme(prefersDark)
  const user = userEvent.setup()
  const { unmount } = render(
    <App
      router={router}
      dataSource={dataSource}
      theme={{ storage: themeStorage, matchMedia: colourScheme.matchMedia }}
    />,
  )
  return {
    user,
    router,
    clock,
    dataSource,
    persistence,
    colourScheme,
    themeStorage,
    unmount,
  }
}
