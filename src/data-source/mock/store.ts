import type { Persistence } from '@/data-source/persistence'
import {
  emptySeed,
  type Seed,
  type SeedCertificate,
  type SeedTutorProfile,
} from '@/data-source/seed'
import type { Lesson } from '@/domain/lessons'
import type { Review } from '@/domain/profiles'
import type { User } from '@/domain/tutors'

const STATE_VERSION = 3

/** Everything the mock DataSource remembers. Later slices add collections. */
export interface MockState {
  version: typeof STATE_VERSION
  users: User[]
  tutorProfiles: SeedTutorProfile[]
  certificates: SeedCertificate[]
  reviews: Review[]
  lessons: Lesson[]
}

function stateFromSeed(seed: Seed): MockState {
  const copy = structuredClone(seed)
  return {
    version: STATE_VERSION,
    users: copy.users,
    tutorProfiles: copy.tutorProfiles,
    certificates: copy.certificates ?? [],
    reviews: copy.reviews ?? [],
    lessons: copy.lessons ?? [],
  }
}

function isMockState(value: unknown): value is MockState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { version?: unknown }).version === STATE_VERSION
  )
}

/**
 * The in-memory store behind the mock. It loads from persistence once (or
 * from the seed when nothing valid is saved) and writes every change straight
 * back, so the demo survives a page reload.
 */
export interface MockStore {
  read(): MockState
  update(change: (state: MockState) => MockState): MockState
}

export function createMockStore(
  persistence: Persistence,
  seed: Seed = emptySeed,
): MockStore {
  const loaded = persistence.load()
  let state = isMockState(loaded) ? loaded : stateFromSeed(seed)
  if (!isMockState(loaded)) persistence.save(state)
  return {
    read: () => state,
    update: (change) => {
      state = change(state)
      persistence.save(state)
      return state
    },
  }
}
