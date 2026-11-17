import { useEffect, useState } from 'react'
import type { LessonView } from '@/domain/lessons'
import { useDataSource } from './dataSourceContext'

/**
 * The session user's lessons (null while loading), per `userId`, read again
 * whenever `version` changes.
 */
export function useLessons(userId: string, version = 0): LessonView[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ userId: string; lessons: LessonView[] } | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listLessons().then((lessons) => {
      if (current) setState({ userId, lessons })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  // The last list stays on screen while it is read again.
  return state?.userId === userId ? state.lessons : null
}
