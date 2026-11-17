import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import { createFakeClock } from '@/data-source/clock'
import { createMockDataSource } from '@/data-source/mock/createMockDataSource'
import { createMemoryPersistence } from '@/data-source/persistence'
import type { Seed } from '@/data-source/seed'

/**
 * Renders the full app (router included) over an in-memory mock DataSource
 * and a fake clock, starting at `route`. Pass a small `seed` built with
 * `@/data-source/contract/fixtures`, or `createDemoSeed(now)` for the demo
 * data. Without one the app starts empty.
 */
export function renderApp({
  route = '/',
  now = '2026-03-02T09:00:00.000Z',
  seed,
}: { route?: string; now?: string; seed?: Seed } = {}) {
  const clock = createFakeClock(now)
  const dataSource = createMockDataSource({
    persistence: createMemoryPersistence(),
    clock,
    seed,
  })
  const router = createMemoryRouter(routes, { initialEntries: [route] })
  const user = userEvent.setup()
  render(<App router={router} dataSource={dataSource} />)
  return { user, router, clock, dataSource }
}
