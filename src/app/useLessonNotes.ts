import { useEffect, useState } from 'react'
import type { DataSource } from '@/data-source/DataSource'
import type { LessonNotesView, QuizResult, QuizView } from '@/domain/lessonNotes'
import { useDataSource } from './dataSourceContext'
import { settle, type Loaded } from './useTutorProfile'

const loading = { status: 'loading' } as const

/** Reads one lesson's AI-mock data for the session user, again when either changes. */
function useLessonRead<T>(
  lessonId: string,
  userId: string,
  read: (dataSource: DataSource, lessonId: string) => Promise<T>,
): Loaded<T> {
  const dataSource = useDataSource()
  const [state, setState] = useState<{ key: string; result: Loaded<T> } | null>(null)
  const key = JSON.stringify([lessonId, userId])

  useEffect(() => {
    let current = true
    settle(read(dataSource, lessonId), (result) => {
      if (current) setState({ key, result })
    })
    return () => {
      current = false
    }
  }, [dataSource, key, lessonId, read])

  return state?.key === key ? state.result : loading
}

const readNotes = (dataSource: DataSource, lessonId: string) => dataSource.getLessonNotes(lessonId)
const readQuiz = (dataSource: DataSource, lessonId: string) => dataSource.getQuiz(lessonId)
const readQuizResult = (dataSource: DataSource, lessonId: string) =>
  dataSource.getQuizResult(lessonId)

/** A lesson's Lesson Notes, or why it has none. */
export function useLessonNotes(lessonId: string, userId: string): Loaded<LessonNotesView> {
  return useLessonRead(lessonId, userId, readNotes)
}

/** A lesson's Quiz, with the Quiz Result once taken. */
export function useQuiz(lessonId: string, userId: string): Loaded<QuizView> {
  return useLessonRead(lessonId, userId, readQuiz)
}

/** A lesson's Quiz Result, or null while the student hasn't taken the Quiz. */
export function useQuizResult(lessonId: string, userId: string): Loaded<QuizResult | null> {
  return useLessonRead(lessonId, userId, readQuizResult)
}
