import { useEffect, useState } from 'react'
import type { TutorSearchQuery, TutorSearchResult } from '@/domain/tutors'
import { useDataSource } from './dataSourceContext'

/** Search results for a query, or null while they load. */
export function useTutorSearch(query: TutorSearchQuery): TutorSearchResult[] | null {
  const dataSource = useDataSource()
  const { subjectId, levelId, minHourlyRate, maxHourlyRate, sort } = query
  const [loaded, setLoaded] = useState<{
    key: string
    results: TutorSearchResult[]
  } | null>(null)
  const key = JSON.stringify([subjectId, levelId, minHourlyRate, maxHourlyRate, sort])

  useEffect(() => {
    let current = true
    void dataSource
      .searchTutors({ subjectId, levelId, minHourlyRate, maxHourlyRate, sort })
      .then((results) => {
        if (current) setLoaded({ key, results })
      })
    return () => {
      current = false
    }
  }, [dataSource, key, subjectId, levelId, minHourlyRate, maxHourlyRate, sort])

  return loaded?.key === key ? loaded.results : null
}
