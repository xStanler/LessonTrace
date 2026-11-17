import { useEffect, useEffectEvent, useState } from 'react'
import type { DataSource } from '@/data-source/DataSource'
import { isDomainError, type DomainErrorCode } from '@/domain/errors'
import { useDataSource } from './dataSourceContext'

/** A DataSource answer as a component sees it. */
export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'refused'; code: DomainErrorCode }
  | { status: 'loaded'; value: T }

const loading = { status: 'loading' } as const

/**
 * Reads `read` from the DataSource and keeps its answer, a DomainError
 * refusal included. It is `loading` until the first answer for `key` (the
 * values the read depends on, such as ids, plus the session user's id where
 * the answer depends on who is logged in), and is read again whenever `key`
 * changes. Bumping `revision` reads it again too, but keeps the last answer
 * on screen meanwhile (e.g. after the user changed something).
 */
export function useDataSourceQuery<T>(
  read: (dataSource: DataSource) => Promise<T>,
  key: readonly unknown[],
  revision = 0,
): Loaded<T> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<T> } | null>(null)
  const keyString = JSON.stringify(key)
  const readNow = useEffectEvent(() => read(dataSource))

  useEffect(() => {
    let current = true
    readNow().then(
      (value) => {
        if (current) setState({ key: keyString, result: { status: 'loaded', value } })
      },
      (error: unknown) => {
        if (!isDomainError(error)) throw error
        if (current) setState({ key: keyString, result: { status: 'refused', code: error.code } })
      },
    )
    return () => {
      current = false
    }
  }, [dataSource, keyString, revision])

  return state?.key === keyString ? state.result : loading
}

/** The loaded value, or null while loading or when refused. */
export function loadedOrNull<T>(loaded: Loaded<T>): T | null {
  return loaded.status === 'loaded' ? loaded.value : null
}
