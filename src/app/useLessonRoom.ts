import { useEffect, useState } from 'react'
import type { LessonView } from '@/domain/lessons'
import { useDataSource } from './dataSourceContext'
import { settle, type Loaded } from './useTutorProfile'

const loading = { status: 'loading' } as const

/**
 * Whether lessons the session student books with `tutorId` would be
 * recorded: null while loading, or when the answer is refused.
 */
export function useWouldLessonsBeRecorded(tutorId: string): boolean | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ tutorId: string; recorded: boolean | null } | null>(null)

  useEffect(() => {
    let current = true
    settle(dataSource.wouldLessonsBeRecorded(tutorId), (result) => {
      if (current) setState({ tutorId, recorded: result.status === 'loaded' ? result.value : null })
    })
    return () => {
      current = false
    }
  }, [dataSource, tutorId])

  return state?.tutorId === tutorId ? state.recorded : null
}

/** Enters a lesson's placeholder room as the session user (per `userId`). */
export function useLessonRoom(lessonId: string, userId: string): Loaded<LessonView> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<LessonView> } | null>(null)
  const key = JSON.stringify([lessonId, userId])

  useEffect(() => {
    let current = true
    settle(dataSource.enterLessonRoom(lessonId), (result) => {
      if (current) setState({ key, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, key, lessonId])

  return state?.key === key ? state.result : loading
}
