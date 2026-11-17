/** Where the DataSource gets "now" from. Time-based rules read it on demand. */
export interface Clock {
  /** The current instant as an ISO timestamp. */
  now(): string
}

export const systemClock: Clock = {
  now: () => new Date().toISOString(),
}

export interface FakeClock extends Clock {
  set(iso: string): void
  advanceBy(milliseconds: number): void
}

/** A clock that only moves when told to, for tests. */
export function createFakeClock(startIso: string): FakeClock {
  let current = new Date(startIso).getTime()
  return {
    now: () => new Date(current).toISOString(),
    set: (iso) => {
      current = new Date(iso).getTime()
    },
    advanceBy: (milliseconds) => {
      current += milliseconds
    },
  }
}
