import { useEffect, useState } from 'react'
import type { LessonRequestView, RequestableStartsWeek } from '@/domain/requests'
import type { LessonLength } from '@/domain/tutors'
import { useDataSource } from './dataSourceContext'
import { settle, type Loaded } from './useTutorProfile'

const loading = { status: 'loading' } as const

/** One week of start times a Lesson Request could be sent for. */
export function useRequestableStarts(
  tutorId: string,
  length: LessonLength,
  weekStart: string | undefined,
): Loaded<RequestableStartsWeek> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{
    key: string
    result: Loaded<RequestableStartsWeek>
  } | null>(null)
  const key = JSON.stringify([tutorId, length, weekStart])

  useEffect(() => {
    let current = true
    settle(dataSource.getRequestableStarts({ tutorId, length, weekStart }), (result) => {
      if (current) setState({ key, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, key, tutorId, length, weekStart])

  return state?.key === key ? state.result : loading
}

/**
 * The session user's Lesson Requests (null while loading), per `userId`,
 * read again whenever `version` changes.
 */
export function useLessonRequests(userId: string, version = 0): LessonRequestView[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ userId: string; requests: LessonRequestView[] } | null>(
    null,
  )

  useEffect(() => {
    let current = true
    void dataSource.listLessonRequests().then((requests) => {
      if (current) setState({ userId, requests })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  // The last list stays on screen while it is read again.
  return state?.userId === userId ? state.requests : null
}
