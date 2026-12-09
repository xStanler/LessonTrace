import { MotionConfig } from 'motion/react'
import { RouterProvider, type createBrowserRouter } from 'react-router'
import type { DataSource } from '@/data-source/DataSource'
import { DataSourceContext } from './dataSourceContext'
import { SessionProvider } from './SessionProvider'
import type { ThemeEnvironment } from './theme'
import { ThemeProvider } from './ThemeProvider'

type Router = ReturnType<typeof createBrowserRouter>

/** The whole app over a given router, DataSource and theme environment. */
export function App({
  router,
  dataSource,
  theme,
}: {
  router: Router
  dataSource: DataSource
  theme: ThemeEnvironment
}) {
  return (
    // Every motion.dev animation follows the system's reduced-motion setting.
    <MotionConfig reducedMotion="user">
      <ThemeProvider environment={theme}>
        <DataSourceContext value={dataSource}>
          <SessionProvider>
            <RouterProvider router={router} />
          </SessionProvider>
        </DataSourceContext>
      </ThemeProvider>
    </MotionConfig>
  )
}
