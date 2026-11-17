import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { getTutorCalendarWeek } from './calendar'
import { CATALOGUE } from './catalogue'
import { getTutorProfile } from './profile'
import { searchTutors } from './search'
import { createMockStore } from './store'

/**
 * The local mock DataSource (ADR 0001): an in-memory store with pluggable
 * persistence and an injected clock. All business rules live in this folder,
 * one module per area.
 */
export const createMockDataSource: DataSourceFactory = ({ persistence, clock, seed }) => {
  const store = createMockStore(persistence, seed)

  /** Runs a rule, turning a thrown DomainError into a rejected Promise. */
  function run<T>(operation: () => T): Promise<T> {
    return new Promise((resolve) => {
      resolve(structuredClone(operation()))
    })
  }

  const dataSource: DataSource = {
    getCatalogue: () => Promise.resolve(structuredClone(CATALOGUE)),
    searchTutors: (query) =>
      Promise.resolve(structuredClone(searchTutors(store.read(), query))),
    getTutorProfile: (tutorId) => run(() => getTutorProfile(store.read(), tutorId)),
    getTutorCalendarWeek: (query) =>
      run(() => getTutorCalendarWeek(store.read(), clock.now(), query)),
  }
  return dataSource
}
