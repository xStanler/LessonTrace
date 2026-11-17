import { useEffect, useState } from 'react'
import type { LateCancellationRequestView } from '@/domain/cancellation'
import { useDataSource } from './dataSourceContext'

/**
 * The late-cancellation requests the session user sent or received (null
 * while loading), per `userId`, read again whenever `version` changes.
 */
export function useLateCancellationRequests(
  userId: string,
  version = 0,
): LateCancellationRequestView[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{
    userId: string
    requests: LateCancellationRequestView[]
  } | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listLateCancellationRequests().then((requests) => {
      if (current) setState({ userId, requests })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  // The last list stays on screen while it is read again.
  return state?.userId === userId ? state.requests : null
}
