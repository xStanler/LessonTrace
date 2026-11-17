import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import { createFakeClock } from '@/data-source/clock'
import { createMockDataSource } from '@/data-source/mock/createMockDataSource'
import { createMemoryPersistence } from '@/data-source/persistence'

/**
 * Renders the full app (router included) over an in-memory mock DataSource
 * and a fake clock, starting at `route`.
 */
export function renderApp({
  route = '/',
  now = '2026-03-02T09:00:00.000Z',
}: { route?: string; now?: string } = {}) {
  const clock = createFakeClock(now)
  const dataSource = createMockDataSource({
    persistence: createMemoryPersistence(),
    clock,
  })
  const router = createMemoryRouter(routes, { initialEntries: [route] })
  const user = userEvent.setup()
  render(<App router={router} dataSource={dataSource} />)
  return { user, router, clock, dataSource }
}
