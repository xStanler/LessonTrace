import type { Persistence } from '@/data-source/persistence'

/** Everything the mock DataSource remembers. Later slices add collections. */
export interface MockState {
  version: 1
}

function initialState(): MockState {
  return { version: 1 }
}

function isMockState(value: unknown): value is MockState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { version?: unknown }).version === 1
  )
}

/**
 * The in-memory store behind the mock. It loads from persistence once and
 * writes every change straight back, so the demo survives a page reload.
 */
export interface MockStore {
  read(): MockState
  update(change: (state: MockState) => MockState): MockState
}

export function createMockStore(persistence: Persistence): MockStore {
  const loaded = persistence.load()
  let state = isMockState(loaded) ? loaded : initialState()
  return {
    read: () => state,
    update: (change) => {
      state = change(state)
      persistence.save(state)
      return state
    },
  }
}
