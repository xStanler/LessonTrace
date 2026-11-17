import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { CATALOGUE } from './catalogue'
import { listNotifications, markNotificationRead } from './notifications'
import { getProfileCompleteness } from './profileCompleteness'
import { searchTutors } from './search'
import { getSessionUser, listDemoUsers, logInAs, logOut } from './session'
import { createMockStore } from './store'

/** Runs a rule, turning a thrown DomainError into a rejected promise. */
function run<T>(operation: () => T): Promise<T> {
  try {
    return Promise.resolve(structuredClone(operation()))
  } catch (error) {
    return Promise.reject(error instanceof Error ? error : new Error(String(error)))
  }
}

/**
 * The local mock DataSource (ADR 0001): an in-memory store with pluggable
 * persistence and an injected clock. All business rules live in this folder,
 * one module per area.
 */
export const createMockDataSource: DataSourceFactory = ({
  persistence,
  clock,
  seed,
}) => {
  const store = createMockStore(persistence, clock, seed)

  const dataSource: DataSource = {
    getCatalogue: () => Promise.resolve(structuredClone(CATALOGUE)),
    searchTutors: (query) =>
      Promise.resolve(structuredClone(searchTutors(store.read(), query))),

    listDemoUsers: () => run(() => listDemoUsers(store.read())),
    getSessionUser: () => run(() => getSessionUser(store.read())),
    logInAs: (userId) => run(() => logInAs(store, userId)),
    logOut: () => run(() => {
      logOut(store)
    }),
    resetDemoData: () => run(() => {
      store.reset()
    }),

    listNotifications: () => run(() => listNotifications(store.read())),
    markNotificationRead: (notificationId) => run(() => {
      markNotificationRead(store, notificationId)
    }),

    getProfileCompleteness: () => run(() => getProfileCompleteness(store.read())),
  }
  return dataSource
}
