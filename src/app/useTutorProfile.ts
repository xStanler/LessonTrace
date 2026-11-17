import { useEffect, useState } from 'react'
import type { CalendarWeek } from '@/domain/calendar'
import { isDomainError, type DomainErrorCode } from '@/domain/errors'
import type { TutorProfile } from '@/domain/profiles'
import { useDataSource } from './dataSourceContext'

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'refused'; code: DomainErrorCode }
  | { status: 'loaded'; value: T }

const loading = { status: 'loading' } as const

/** Settles a DataSource answer into a Loaded value. */
export function settle<T>(promise: Promise<T>, done: (result: Loaded<T>) => void) {
  promise.then(
    (value) => {
      done({ status: 'loaded', value })
    },
    (error: unknown) => {
      if (!isDomainError(error)) throw error
      done({ status: 'refused', code: error.code })
    },
  )
}

/**
 * The public Tutor Profile. Bumping `revision` reads it again, keeping the
 * profile shown meanwhile (e.g. after the student saved a Review).
 */
export function useTutorProfile(tutorId: string, revision = 0): Loaded<TutorProfile> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<TutorProfile> } | null>(null)

  useEffect(() => {
    let current = true
    settle(dataSource.getTutorProfile(tutorId), (result) => {
      if (current) setState({ key: tutorId, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, tutorId, revision])

  return state?.key === tutorId ? state.result : loading
}

/** One week of the tutor's calendar; the current week without `weekStart`. */
export function useTutorCalendarWeek(
  tutorId: string,
  weekStart: string | undefined,
): Loaded<CalendarWeek> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<CalendarWeek> } | null>(null)
  const key = JSON.stringify([tutorId, weekStart])

  useEffect(() => {
    let current = true
    settle(dataSource.getTutorCalendarWeek({ tutorId, weekStart }), (result) => {
      if (current) setState({ key, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, key, tutorId, weekStart])

  return state?.key === key ? state.result : loading
}
