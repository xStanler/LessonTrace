import type { Clock } from './clock'
import type { DataSource } from './DataSource'
import type { Persistence } from './persistence'
import type { Seed } from './seed'

export interface DataSourceDependencies {
  persistence: Persistence
  clock: Clock
  /** The starting data, used when persistence holds no valid saved state. */
  seed?: Seed
}

/** Builds a DataSource; the contract suite runs against any factory. */
export type DataSourceFactory = (deps: DataSourceDependencies) => DataSource
