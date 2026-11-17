import type { SignUpInput } from '@/domain/accounts'
import { DomainError } from '@/domain/errors'
import type { User } from '@/domain/tutors'
import { requireSessionUser } from './actor'
import { newId } from './newId'
import { settleStartedLessons } from './recording'
import type { MockStore } from './store'

/**
 * Mock sign-up: creates a local user with the chosen role and Recording
 * Consent, logs them in and offers them in the "log in as…" picker. A new
 * Tutor gets an empty profile to fill in.
 */
export function signUp(store: MockStore, now: string, input: SignUpInput): User {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name === '') throw new DomainError('name-required')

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
