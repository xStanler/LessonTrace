import { DomainError } from '@/domain/errors'
import type { User } from '@/domain/tutors'
import type { MockState, MockStore } from './store'

/** The seed's demo personas in their order, or every user when it names none. */
export function listDemoUsers(state: MockState): User[] {
  const { demoUserIds } = state
  if (demoUserIds === null) return state.users
  return demoUserIds.flatMap((id) => state.users.filter((user) => user.id === id))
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
