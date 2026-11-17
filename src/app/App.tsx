import { RouterProvider, type createBrowserRouter } from 'react-router'
import type { DataSource } from '@/data-source/DataSource'
import { DataSourceContext } from './dataSourceContext'

type Router = ReturnType<typeof createBrowserRouter>

/** The whole app over a given router and DataSource. */
export function App({
  router,
  dataSource,
}: {
  router: Router
  dataSource: DataSource
}) {
  return (
    <DataSourceContext value={dataSource}>
      <RouterProvider router={router} />
    </DataSourceContext>
  )
}
