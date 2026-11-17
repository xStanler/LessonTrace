import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { CATALOGUE } from './catalogue'
import { searchTutors } from './search'
import { createMockStore } from './store'

/**
 * The local mock DataSource (ADR 0001): an in-memory store with pluggable
 * persistence and an injected clock. All business rules live in this folder,
 * one module per area.
 */
export const createMockDataSource: DataSourceFactory = ({ persistence, seed }) => {
  const store = createMockStore(persistence, seed)

  const dataSource: DataSource = {
    getCatalogue: () => Promise.resolve(structuredClone(CATALOGUE)),
    searchTutors: (query) =>
      Promise.resolve(structuredClone(searchTutors(store.read(), query))),
  }
  return dataSource
}
