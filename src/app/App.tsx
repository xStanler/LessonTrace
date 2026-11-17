import { RouterProvider, type createBrowserRouter } from 'react-router'
import type { DataSource } from '@/data-source/DataSource'
import { DataSourceContext } from './dataSourceContext'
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
    <ThemeProvider environment={theme}>
      <DataSourceContext value={dataSource}>
        <RouterProvider router={router} />
      </DataSourceContext>
    </ThemeProvider>
  )
}
