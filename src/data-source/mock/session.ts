import { DEMO_PASSWORD, DEMO_PASSWORD_HASH } from '@/data-source/demoAccounts'
import { normalizeEmail, type DemoAccount, type LogInInput } from '@/domain/accounts'
import { DomainError } from '@/domain/errors'
import type { User } from '@/domain/tutors'
import { verifyPassword } from './passwords'
import type { MockState, MockStore } from './store'

/** The seed's demo personas in their order (every user when it names none), with their log-in. */
export function listDemoAccounts(state: MockState): DemoAccount[] {
  const users =
    state.demoUserIds === null
      ? state.users
      : state.demoUserIds.flatMap((id) => state.users.filter((user) => user.id === id))
  return users.map((user) => {
    const account = state.accounts.find((each) => each.userId === user.id)
    return {
      user,
      email: account?.email ?? '',
      password: account?.passwordHash === DEMO_PASSWORD_HASH ? DEMO_PASSWORD : null,
    }
  })
}

export function getSessionUser(state: MockState): User | null {
  return state.users.find((user) => user.id === state.sessionUserId) ?? null
}

/**
 * Logs in with e-mail and password. An unknown e-mail and a wrong password
 * both reject with 'invalid-credentials', so the answer doesn't reveal who
 * has an account.
 */
export async function logIn(store: MockStore, input: LogInInput): Promise<User> {
  const state = store.read()
  const account = state.accounts.find((each) => each.email === normalizeEmail(input.email))
  const user = state.users.find((each) => each.id === account?.userId)
  const matches =
    account !== undefined && (await verifyPassword(input.password, account.passwordHash))
  if (!matches || user === undefined) throw new DomainError('invalid-credentials')
  store.update((current) => ({ ...current, sessionUserId: user.id }))
  return user
}

/** The demo shortcut: logs in as a persona without the password. */
export function logInAs(store: MockStore, userId: string): User {
  const user = store.read().users.find((candidate) => candidate.id === userId)
  if (user === undefined) throw new DomainError('not-found', `No user ${userId}`)
  store.update((state) => ({ ...state, sessionUserId: user.id }))
  return user
}

export function logOut(store: MockStore): void {
  store.update((state) => ({ ...state, sessionUserId: null }))
}
