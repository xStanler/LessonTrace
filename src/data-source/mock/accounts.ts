import {
  isValidEmail,
  normalizeEmail,
  PASSWORD_MIN_LENGTH,
  type ChangePasswordInput,
  type OwnAccount,
  type SignUpInput,
} from '@/domain/accounts'
import { DomainError } from '@/domain/errors'
import type { User } from '@/domain/tutors'
import { requireSessionUser } from './actor'
import { newId } from './newId'
import { hashPassword, verifyPassword } from './passwords'
import { settleStartedLessons } from './recording'
import type { MockState, MockStore } from './store'

function requirePasswordLength(password: string): void {
  if (password.length < PASSWORD_MIN_LENGTH) throw new DomainError('password-too-short')
}

/**
 * Sign-up: creates a user with the chosen role and Recording Consent, and an
 * account with their e-mail and a hash of their password, then logs them in.
 * A new Tutor gets an empty profile to fill in. Checks run in form order:
 * name, e-mail, password.
 */
export async function signUp(store: MockStore, now: string, input: SignUpInput): Promise<User> {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name === '') throw new DomainError('name-required')
  if (!isValidEmail(input.email)) throw new DomainError('email-invalid')
  const email = normalizeEmail(input.email)
  if (store.read().accounts.some((each) => each.email === email)) {
    throw new DomainError('email-taken')
  }
  requirePasswordLength(input.password)
  const passwordHash = await hashPassword(input.password)
  // Hashing waits; someone may have taken the e-mail meanwhile.
  if (store.read().accounts.some((each) => each.email === email)) {
    throw new DomainError('email-taken')
  }

  const user: User = {
    id: newId(input.role, name),
    name,
    photoUrl: null,
    roles: [input.role],
    recordingConsent: input.recordingConsent,
  }
  store.update((state) => ({
    ...state,
    users: [...state.users, user],
    accounts: [...state.accounts, { userId: user.id, email, passwordHash }],
    tutorProfiles:
      input.role === 'tutor'
        ? [
            ...state.tutorProfiles,
            // Not approved yet; vetting is switched off, so it doesn't matter.
            { tutorId: user.id, bio: '', approved: false, offerings: [], availability: [] },
          ]
        : state.tutorProfiles,
    notifications: [
      ...state.notifications,
      {
        id: newId('notification-welcome'),
        recipientId: user.id,
        type: 'welcome',
        createdAt: now,
        read: false,
      },
    ],
    demoUserIds: state.demoUserIds === null ? null : [...state.demoUserIds, user.id],
    sessionUserId: user.id,
  }))
  return user
}

function requireOwnAccount(state: MockState) {
  const user = requireSessionUser(state)
  const account = state.accounts.find((each) => each.userId === user.id)
  if (account === undefined) throw new DomainError('not-found', `No account for ${user.id}`)
  return account
}

export function getOwnAccount(state: MockState): OwnAccount {
  return { email: requireOwnAccount(state).email }
}

/** Replaces the session user's password, once they prove they know the current one. */
export async function changePassword(store: MockStore, input: ChangePasswordInput): Promise<void> {
  const account = requireOwnAccount(store.read())
  if (!(await verifyPassword(input.currentPassword, account.passwordHash))) {
    throw new DomainError('wrong-current-password')
  }
  requirePasswordLength(input.newPassword)
  const passwordHash = await hashPassword(input.newPassword)
  store.update((state) => ({
    ...state,
    accounts: state.accounts.map((each) =>
      each.userId === account.userId ? { ...each, passwordHash } : each,
    ),
  }))
}

/**
 * Gives or withdraws the session user's Recording Consent. Lessons that have
 * already started keep whether they were recorded; later ones follow.
 */
export function updateRecordingConsent(
  store: MockStore,
  now: string,
  recordingConsent: boolean,
): User {
  const user = requireSessionUser(store.read())
  const updated = { ...user, recordingConsent }
  store.update((state) => {
    const settled = settleStartedLessons(state, now, user.id)
    return {
      ...settled,
      users: settled.users.map((each) => (each.id === user.id ? updated : each)),
    }
  })
  return updated
}
