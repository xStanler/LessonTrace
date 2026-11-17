import { DomainError } from '@/domain/errors'
import type { SeedQuiz, SeedQuizResult } from '@/data-source/seed'
import type {
  LessonNotesView,
  NoLessonNotesReason,
  QuizAnswers,
  QuizResult,
  QuizStatus,
  QuizView,
} from '@/domain/lessonNotes'
import type { Lesson, LessonView } from '@/domain/lessons'
import { requireRole, requireSessionUser } from './actor'
import { lessonViewOf } from './lessons'
import type { MockState, MockStore } from './store'

/**
 * The AI mock: static Lesson Notes and Quizzes attached to past recorded
 * lessons, and the Quiz Results students submit. Only a lesson's tutor and
 * student see any of it.
 */

/** Lesson `lessonId`, if the session user is its tutor or student. */
function lessonOfParty(state: MockState, lessonId: string): Lesson {
  const user = requireSessionUser(state)
  const lesson = state.lessons.find(
    (each) =>
      each.id === lessonId && (each.tutorId === user.id || each.studentId === user.id),
  )
  if (lesson === undefined) throw new DomainError('not-found', `No lesson ${lessonId}`)
  return lesson
}

function quizStatusOf(state: MockState, lessonId: string): QuizStatus | null {
  const quiz = state.quizzes.find((each) => each.lessonId === lessonId)
  if (quiz === undefined) return null
  return {
    questionCount: quiz.questions.length,
    taken: state.quizResults.some((each) => each.lessonId === lessonId),
  }
}

/**
 * A lesson's Lesson Notes: only a completed lesson that was recorded has
 * them, and in the mock only when static notes were seeded for it.
 */
export function getLessonNotes(state: MockState, now: string, lessonId: string): LessonNotesView {
  const lesson = lessonViewOf(state, now, lessonOfParty(state, lessonId))
  const stored = state.lessonNotes.find((each) => each.lessonId === lessonId)
  const reason = noNotesReasonFor(lesson, stored !== undefined)
  if (reason === null && stored !== undefined) {
    return { lesson, notes: stored.notes, quiz: quizStatusOf(state, lessonId) }
  }
  return { lesson, notes: null, noNotesReason: reason ?? 'notes-not-available', quiz: null }
}

function noNotesReasonFor(lesson: LessonView, hasNotes: boolean): NoLessonNotesReason | null {
  switch (lesson.status) {
    case 'scheduled':
      return 'lesson-not-finished'
    case 'cancelled':
    case 'late-cancelled':
    case 'no-show':
      return 'lesson-not-held'
    case 'completed':
      if (!lesson.recorded) return 'not-recorded'
      return hasNotes ? null : 'notes-not-available'
  }
}

/** The Quiz of lesson `lessonId`, if the session user is its tutor or student. */
function quizOfParty(state: MockState, lessonId: string): { lesson: Lesson; quiz: SeedQuiz } {
  const lesson = lessonOfParty(state, lessonId)
  const quiz = state.quizzes.find((each) => each.lessonId === lessonId)
  if (quiz === undefined) throw new DomainError('not-found', `No Quiz for lesson ${lessonId}`)
  return { lesson, quiz }
}

/** Grades submitted answers against the Quiz's stored correct answers. */
function gradeOf(quiz: SeedQuiz, submitted: SeedQuizResult): QuizResult {
  const answers = quiz.questions.map(({ id, prompt, options, correctOptionId }) => {
    const chosenOptionId = submitted.answers[id] ?? ''
    return {
      questionId: id,
      prompt,
      options,
      chosenOptionId,
      correctOptionId,
      correct: chosenOptionId === correctOptionId,
    }
  })
  return {
    lessonId: quiz.lessonId,
    submittedAt: submitted.submittedAt,
    correctCount: answers.filter((each) => each.correct).length,
    questionCount: answers.length,
    answers,
  }
}

function resultOf(state: MockState, quiz: SeedQuiz): QuizResult | null {
  const submitted = state.quizResults.find((each) => each.lessonId === quiz.lessonId)
  return submitted === undefined ? null : gradeOf(quiz, submitted)
}

/** A lesson's Quiz without its correct answers, with the result once taken. */
export function getQuiz(state: MockState, now: string, lessonId: string): QuizView {
  const { lesson, quiz } = quizOfParty(state, lessonId)
  return {
    lesson: lessonViewOf(state, now, lesson),
    questions: quiz.questions.map(({ id, prompt, options }) => ({ id, prompt, options })),
    result: resultOf(state, quiz),
  }
}

/** The lesson's student submits their answers; they are graded at once. */
export function submitQuizAnswers(
  store: MockStore,
  now: string,
  lessonId: string,
  answers: QuizAnswers,
): QuizResult {
  const state = store.read()
  requireRole(state, 'student')
  const { quiz } = quizOfParty(state, lessonId)
  if (state.quizResults.some((each) => each.lessonId === lessonId)) {
    throw new DomainError('quiz-already-taken', `The Quiz for lesson ${lessonId} was taken`)
  }
  const complete = quiz.questions.every((question) =>
    question.options.some((option) => option.id === answers[question.id]),
  )
  if (!complete) {
    throw new DomainError('quiz-answers-incomplete', 'Every question needs one of its options')
  }
  const submitted: SeedQuizResult = { lessonId, submittedAt: now, answers: { ...answers } }
  store.update((state) => ({ ...state, quizResults: [...state.quizResults, submitted] }))
  return gradeOf(quiz, submitted)
}

/** The Quiz Result of a lesson, or null while the student hasn't taken it. */
export function getQuizResult(state: MockState, lessonId: string): QuizResult | null {
  return resultOf(state, quizOfParty(state, lessonId).quiz)
}
