import { useEffect, useState } from 'react'
import type { OwnReview } from '@/domain/profiles'
import { useDataSource } from './dataSourceContext'

/** The session student's own Reviews (null while loading), per `userId`. */
export function useOwnReviews(userId: string): OwnReview[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ userId: string; reviews: OwnReview[] } | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listOwnReviews().then((reviews) => {
      if (current) setState({ userId, reviews })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId])

  return state?.userId === userId ? state.reviews : null
}
