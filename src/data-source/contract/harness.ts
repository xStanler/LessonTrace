import { createFakeClock } from '@/data-source/clock'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { createMemoryPersistence } from '@/data-source/persistence'
import type { SeedSource } from '@/data-source/seed'

export const DEFAULT_CONTRACT_NOW = '2026-03-02T09:00:00.000Z'

export interface ContractSetUpOptions {
  /** Small explicit fixtures (see fixtures.ts), never the demo seed. */
  seed?: SeedSource
  now?: string
}

/**
 * Turns a DataSource factory into the `setUp` every contract area uses: a
 * fresh DataSource over memory persistence and a fake clock.
 */
export function createSetUp(createDataSource: DataSourceFactory) {
  return ({ seed, now = DEFAULT_CONTRACT_NOW }: ContractSetUpOptions = {}) => {
    const clock = createFakeClock(now)
    const persistence = createMemoryPersistence()
    const dataSource = createDataSource({ persistence, clock, seed })
    /** A fresh DataSource over the same persistence, like a page reload. */
    const reload = () => createDataSource({ persistence, clock, seed })
    return { dataSource, clock, persistence, reload }
  }
}

export type ContractSetUp = ReturnType<typeof createSetUp>
