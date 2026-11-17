import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { getTutorCalendarWeek } from './calendar'
import { CATALOGUE } from './catalogue'
import { listLessons } from './lessons'
import { listNotifications, markNotificationRead } from './notifications'
import { getTutorProfile } from './profile'
import { getProfileCompleteness } from './profileCompleteness'
import {
  approveLessonRequest,
  createLessonRequest,
  declineLessonRequest,
  getRequestableStarts,
  listLessonRequests,
} from './requests'
import { searchTutors } from './search'
import { getSessionUser, listDemoUsers, logInAs, logOut } from './session'
import { createMockStore } from './store'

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

    getRequestableStarts: (query) =>
      run(() => getRequestableStarts(store.read(), clock.now(), query)),
    createLessonRequest: (input) =>
      run(() => createLessonRequest(store, clock.now(), input)),
    listLessonRequests: () => run(() => listLessonRequests(store.read())),
    approveLessonRequest: (requestId) =>
      run(() => approveLessonRequest(store, clock.now(), requestId)),
    declineLessonRequest: (requestId, message) =>
      run(() => declineLessonRequest(store, clock.now(), requestId, message)),

    listLessons: () => run(() => listLessons(store.read(), clock.now())),
  }
  return dataSource
}
