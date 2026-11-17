import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import './index.css'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import { createBrowserThemeEnvironment } from '@/app/theme'
import { systemClock } from '@/data-source/clock'
import { createDemoSeed } from '@/data-source/demoSeed'
import { createMockDataSource } from '@/data-source/mock/createMockDataSource'
import { createLocalStoragePersistence } from '@/data-source/persistence'

const dataSource = createMockDataSource({
  persistence: createLocalStoragePersistence('lessontrace-demo'),
  clock: systemClock,
  // Built from the clock's now, at first load and on every reset.
  seed: createDemoSeed,
})
const router = createBrowserRouter(routes)

const root = document.getElementById('root')
if (root === null) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App
      router={router}
      dataSource={dataSource}
      theme={createBrowserThemeEnvironment()}
    />
  </StrictMode>,
)
