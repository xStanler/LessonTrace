import type { Clock } from './clock'
import type { DataSource } from './DataSource'
import type { Persistence } from './persistence'

export interface DataSourceDependencies {
  persistence: Persistence
  clock: Clock
}

/** Builds a DataSource; the contract suite runs against any factory. */
export type DataSourceFactory = (deps: DataSourceDependencies) => DataSource
