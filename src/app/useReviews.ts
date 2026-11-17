import { useEffect, useState } from 'react'
import type { ReviewEligibility } from '@/domain/profiles'
import { useDataSource } from './dataSourceContext'
import { settle, type Loaded } from './useTutorProfile'

const loading = { status: 'loading' } as const

/**
 * Whether the session student (per `userId`) may review `tutorId`, and their
 * Review of that tutor so far.
 */
export function useReviewEligibility(tutorId: string, userId: string): Loaded<ReviewEligibility> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<ReviewEligibility> } | null>(
    null,
  )
  const key = JSON.stringify([tutorId, userId])

  useEffect(() => {
    let current = true
    settle(dataSource.getReviewEligibility(tutorId), (result) => {
      if (current) setState({ key, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, key, tutorId])

  return state?.key === key ? state.result : loading
}
