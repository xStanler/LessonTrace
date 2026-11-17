import type { Clock } from './clock'
import type { DataSource } from './DataSource'
import type { Persistence } from './persistence'
import type { SeedSource } from './seed'

export interface DataSourceDependencies {
  persistence: Persistence
  clock: Clock
  /**
   * The starting data, used when persistence holds no valid saved state and
   * again on "reset demo data". A function is called with the clock's now
   * each time, so seeded dates stay current.
   */
  seed?: SeedSource
}

/** Builds a DataSource; the contract suite runs against any factory. */
export type DataSourceFactory = (deps: DataSourceDependencies) => DataSource
