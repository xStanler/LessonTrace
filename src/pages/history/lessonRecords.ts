import type { DataSource } from '@/data-source/DataSource'
import type { LessonNotes, QuizResult } from '@/domain/lessonNotes'
import type { LessonView } from '@/domain/lessons'

/** A completed lesson with whatever it left behind: notes and the quiz result. */
export interface LessonRecord {
  lesson: LessonView
  notes: LessonNotes | null
  quiz: QuizResult | null
}

async function orNull<T>(load: Promise<T>): Promise<T | null> {
  try {
    return await load
  } catch {
    return null
  }
}

/** The session user's completed lessons, newest first, each with its notes and quiz result. */
export async function loadLessonRecords(ds: DataSource): Promise<{ records: LessonRecord[]; lessons: LessonView[] }> {
  const lessons = await ds.listLessons()
  const completed = lessons
    .filter((each) => each.status === 'completed')
    .sort((a, b) => b.start.localeCompare(a.start))
  const records = await Promise.all(
    completed.map(async (lesson) => {
      if (!lesson.recorded) return { lesson, notes: null, quiz: null }
      const [view, quiz] = await Promise.all([
        orNull(ds.getLessonNotes(lesson.id)),
        orNull(ds.getQuizResult(lesson.id)),
      ])
      return { lesson, notes: view?.notes ?? null, quiz }
    }),
  )
  return { records, lessons }
}

/** The share of quiz answers that were right, in whole percent, or null without quizzes. */
export function averageScore(records: LessonRecord[]): number | null {
  const taken = records.flatMap((each) => (each.quiz ? [each.quiz] : []))
  const questions = taken.reduce((sum, each) => sum + each.questionCount, 0)
  if (questions === 0) return null
  const correct = taken.reduce((sum, each) => sum + each.correctCount, 0)
  return Math.round((correct / questions) * 100)
}
