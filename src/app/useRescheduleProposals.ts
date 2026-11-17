import { useEffect, useState } from 'react'
import { isDomainError } from '@/domain/errors'
import type { RescheduleProposalView, RescheduleTarget } from '@/domain/reschedule'
import { useDataSource } from './dataSourceContext'

/**
 * The Reschedule Proposals of the session user's lessons (null while
 * loading), per `userId`, read again whenever `version` changes.
 */
export function useRescheduleProposals(
  userId: string,
  version = 0,
): RescheduleProposalView[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{
    userId: string
    proposals: RescheduleProposalView[]
  } | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listRescheduleProposals().then((proposals) => {
      if (current) setState({ userId, proposals })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  // The last list stays on screen while it is read again.
  return state?.userId === userId ? state.proposals : null
}

/**
 * The starts the session user could propose for `target` on the local
 * `date` (null while loading; empty when the date can't be used).
 */
export function useRescheduleStarts(target: RescheduleTarget, date: string): string[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; starts: string[] } | null>(null)
  const key = JSON.stringify([target, date])

  useEffect(() => {
    let current = true
    const [queryTarget] = JSON.parse(key) as [RescheduleTarget, string]
    const query = { target: queryTarget, date }
    void dataSource.getRescheduleStarts(query).then(
      (starts) => {
        if (current) setState({ key, starts })
      },
      (caught: unknown) => {
        if (!isDomainError(caught)) throw caught
        if (current) setState({ key, starts: [] })
      },
    )
    return () => {
      current = false
    }
  }, [dataSource, key, date])

  return state?.key === key ? state.starts : null
}
