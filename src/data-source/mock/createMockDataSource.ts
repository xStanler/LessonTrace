import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { CATALOGUE } from './catalogue'
import { createMockStore } from './store'

/**
 * The local mock DataSource (ADR 0001): an in-memory store with pluggable
 * persistence and an injected clock. All business rules live here.
 */
export const createMockDataSource: DataSourceFactory = ({ persistence }) => {
  // Later slices read and write the store; the catalogue is fixed in code.
  createMockStore(persistence)

  const dataSource: DataSource = {
    getCatalogue: () => Promise.resolve(structuredClone(CATALOGUE)),
  }
  return dataSource
}
