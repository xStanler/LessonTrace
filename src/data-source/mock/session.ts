import { DomainError } from '@/domain/errors'
import type { User } from '@/domain/tutors'
import type { MockState, MockStore } from './store'

/** Every seeded user, in seed order. */
export function listDemoUsers(state: MockState): User[] {
  return state.users
}

export function getSessionUser(state: MockState): User | null {
  return state.users.find((user) => user.id === state.sessionUserId) ?? null
}

export function logInAs(store: MockStore, userId: string): User {
  const user = store.read().users.find((candidate) => candidate.id === userId)
  if (user === undefined) throw new DomainError('not-found', `No user ${userId}`)
  store.update((state) => ({ ...state, sessionUserId: user.id }))
  return user
}

export function logOut(store: MockStore): void {
  store.update((state) => ({ ...state, sessionUserId: null }))
}
