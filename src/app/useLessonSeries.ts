import { useEffect, useState } from 'react'
import type { LessonSeriesView } from '@/domain/lessons'
import { useDataSource } from './dataSourceContext'

/**
 * The session user's Lesson Series (null while loading), per `userId`, read
 * again whenever `version` changes.
 */
export function useLessonSeries(userId: string, version = 0): LessonSeriesView[] | null {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ userId: string; series: LessonSeriesView[] } | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listLessonSeries().then((series) => {
      if (current) setState({ userId, series })
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  // The last list stays on screen while it is read again.
  return state?.userId === userId ? state.series : null
}
