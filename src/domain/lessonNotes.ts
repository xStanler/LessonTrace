import type { LessonView } from './lessons'

/**
 * The AI part of a lesson, mocked: Lesson Notes, a Quiz and the Quiz Result.
 * Static content is attached to a few past recorded lessons; nothing is
 * generated.
 */

/** One titled part of the Lesson Notes, as a list of points. */
export interface LessonNotesSection {
  heading: string
  points: string[]
}

/** The summary of a lesson, shared by its tutor and student. */
export interface LessonNotes {
  /** A short paragraph on what the lesson covered. */
  summary: string
  sections: LessonNotesSection[]
}

/**
 * Why a lesson has no Lesson Notes: it hasn't finished yet, it was completed
 * without being recorded (either side had no Recording Consent), it was
 * never held (cancelled or a No-show), or it was recorded but the demo has
 * no static notes for it.
 */
export type NoLessonNotesReason =
  | 'lesson-not-finished'
  | 'not-recorded'
  | 'lesson-not-held'
  | 'notes-not-available'

/** Whether a lesson has a Quiz, and whether the student has taken it. */
export interface QuizStatus {
  questionCount: number
  taken: boolean
}

/** A lesson with its Lesson Notes, as its tutor or student reads them. */
export type LessonNotesView =
  | { lesson: LessonView; notes: LessonNotes; quiz: QuizStatus | null }
  | { lesson: LessonView; notes: null; noNotesReason: NoLessonNotesReason; quiz: null }

export interface QuizOption {
  id: string
  text: string
}

/** A multiple-choice question, without its correct answer. */
export interface QuizQuestion {
  id: string
  prompt: string
  options: QuizOption[]
}

/** A Quiz question as stored, with the option that is right. */
export interface QuizQuestionWithAnswer extends QuizQuestion {
  correctOptionId: string
}

/** The student's chosen option per question id. */
export type QuizAnswers = Record<string, string>

/** One graded answer in a Quiz Result. */
export interface GradedQuizAnswer {
  questionId: string
  prompt: string
  options: QuizOption[]
  chosenOptionId: string
  correctOptionId: string
  correct: boolean
}

/** The student's answers to a Quiz, each graded automatically. */
export interface QuizResult {
  lessonId: string
  /** ISO timestamp. */
  submittedAt: string
  correctCount: number
  questionCount: number
  answers: GradedQuizAnswer[]
}

/** A lesson's Quiz as the student takes it, with the result once taken. */
export interface QuizView {
  lesson: LessonView
  questions: QuizQuestion[]
  result: QuizResult | null
}
