/**
 * Where the mock DataSource keeps its store between page loads. The app uses
 * localStorage; tests use plain memory.
 */
export interface Persistence {
  load(): unknown
  save(state: unknown): void
}

export function createMemoryPersistence(): Persistence {
  let saved: unknown = undefined
  return {
    load: () => (saved === undefined ? undefined : structuredClone(saved)),
    save: (state) => {
      saved = structuredClone(state)
    },
  }
}

export function createLocalStoragePersistence(key: string): Persistence {
  return {
    load: () => {
      try {
        const raw = localStorage.getItem(key)
        return raw === null ? undefined : (JSON.parse(raw) as unknown)
      } catch {
        return undefined
      }
    },
    save: (state) => {
      try {
        localStorage.setItem(key, JSON.stringify(state))
      } catch {
        // Storage full or blocked: the demo keeps working in memory.
      }
    },
  }
}
