import type { CreateLessonRequestInput } from '@/domain/requests'

/** What the student chose: a one-time lesson, or a weekly series and how it ends. */
export interface SeriesChoice {
  weekly: boolean
  ending: 'until-cancelled' | 'on-date'
  /** "YYYY-MM-DD" from the date input, possibly empty. */
  endDate: string
}

export const oneTimeLesson: SeriesChoice = { weekly: false, ending: 'until-cancelled', endDate: '' }

/** The `series` part of a Lesson Request for the choice (the DataSource checks the date). */
export function seriesInputOf(choice: SeriesChoice): CreateLessonRequestInput['series'] {
  if (!choice.weekly) return undefined
  return { endDate: choice.ending === 'until-cancelled' ? null : choice.endDate }
}
