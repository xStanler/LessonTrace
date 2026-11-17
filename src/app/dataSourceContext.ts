import { createContext, use } from 'react'
import type { DataSource } from '@/data-source/DataSource'

export const DataSourceContext = createContext<DataSource | null>(null)

/** The DataSource the app runs against (the mock today, a backend later). */
export function useDataSource(): DataSource {
  const dataSource = use(DataSourceContext)
  if (dataSource === null) {
    throw new Error('useDataSource must be used inside the App')
  }
  return dataSource
}
