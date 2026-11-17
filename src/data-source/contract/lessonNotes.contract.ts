import { describe, expect, it } from 'vitest'
import { lesson, lessonNotes, quiz, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// now (the harness default) = Monday 2 March 2026, 10:00 Warsaw.
const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna' }), tutor({ id: 'tutor-piotr' })],
  students: [student({ id: 'student-ola' }), student({ id: 'student-kuba' })],
  lessons: [
    // Recorded last week, with Lesson Notes and a Quiz.
    lesson({ id: 'recorded', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-02-23T16:00:00.000Z' }),
    // Finished last week without being recorded.
    lesson({ id: 'unrecorded', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-02-25T16:00:00.000Z', recorded: false }),
    // Recorded last week, but the mock has no Lesson Notes for it.
    lesson({ id: 'recorded-without-notes', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-02-26T16:00:00.000Z', recorded: true }),
    // Next week.
    lesson({ id: 'upcoming', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-03-09T16:00:00.000Z' }),
  ],
  lessonNotes: [lessonNotes({ lessonId: 'recorded' })],
  quizzes: [quiz({ lessonId: 'recorded' })],
})

export function describeLessonNotesContract(setUp: ContractSetUp) {
  describe('Lesson Notes', () => {
    it("the lesson's tutor and student read the same Lesson Notes", async () => {
      const { dataSource } = setUp({ seed })

      await dataSource.logInAs('student-ola')
      const forStudent = await dataSource.getLessonNotes('recorded')
      await dataSource.logInAs('tutor-anna')
      const forTutor = await dataSource.getLessonNotes('recorded')

      expect(forStudent.lesson.id).toBe('recorded')
      expect(forStudent.lesson.status).toBe('completed')
      expect(forStudent.notes).toEqual({
        summary: 'Powtórzyliśmy funkcję kwadratową.',
        sections: [{ heading: 'Najważniejsze wzory', points: ['Δ = b² − 4ac'] }],
      })
      expect(forTutor.notes).toEqual(forStudent.notes)
      expect(forStudent.quiz).toEqual({ questionCount: 2, taken: false })
    })

    it('a lesson without Lesson Notes says why: not recorded, not finished yet, not held or none in the demo', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          lessons: [
            ...(seed.lessons ?? []),
            lesson({
              id: 'cancelled',
              tutorId: 'tutor-anna',
              studentId: 'student-ola',
              start: '2026-02-24T16:00:00.000Z',
              status: 'cancelled',
              cancelledBy: 'student',
            }),
          ],
        },
      })
      await dataSource.logInAs('student-ola')

      const reasonFor = async (lessonId: string) => {
        const view = await dataSource.getLessonNotes(lessonId)
        return view.notes === null ? [view.noNotesReason, view.quiz] : 'has notes'
      }
      expect(await reasonFor('unrecorded')).toEqual(['not-recorded', null])
      expect(await reasonFor('upcoming')).toEqual(['lesson-not-finished', null])
      expect(await reasonFor('cancelled')).toEqual(['lesson-not-held', null])
      expect(await reasonFor('recorded-without-notes')).toEqual(['notes-not-available', null])
    })

    it('a past lesson is unrecorded when either side had no Recording Consent', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna' })],
          students: [student({ id: 'student-kacper', recordingConsent: false })],
          lessons: [lesson({ id: 'past', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-02-23T16:00:00.000Z' })],
        }),
      })
      await dataSource.logInAs('tutor-anna')

      const view = await dataSource.getLessonNotes('past')

      expect(view.notes === null ? view.noNotesReason : 'has notes').toBe('not-recorded')
    })

    it("only the lesson's tutor and student can read its Lesson Notes", async () => {
      const { dataSource } = setUp({ seed })
      await expect(dataSource.getLessonNotes('recorded')).rejects.toMatchObject({ code: 'not-logged-in' })

      await dataSource.logInAs('student-kuba')
      await expect(dataSource.getLessonNotes('recorded')).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logInAs('tutor-piotr')
      await expect(dataSource.getLessonNotes('recorded')).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.getLessonNotes('no-such-lesson')).rejects.toMatchObject({ code: 'not-found' })
    })
  })

  describe('Quiz and Quiz Result', () => {
    it('the student sees the Quiz questions without the correct answers', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-ola')

      const view = await dataSource.getQuiz('recorded')

      expect(view.lesson.id).toBe('recorded')
      expect(view.result).toBeNull()
      expect(view.questions).toEqual([
        {
          id: 'delta',
          prompt: 'Ile wynosi Δ dla x² − 4x + 4?',
          options: [
            { id: 'delta-a', text: '4' },
            { id: 'delta-b', text: '0' },
            { id: 'delta-c', text: '−4' },
          ],
        },
        {
          id: 'vertex',
          prompt: 'Gdzie leży wierzchołek paraboli y = (x − 2)²?',
          options: [
            { id: 'vertex-a', text: '(2, 0)' },
            { id: 'vertex-b', text: '(−2, 0)' },
          ],
        },
      ])
    })

    it('submitted answers are graded against the stored correct answers, and the tutor reads the Quiz Result', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-ola')
      clock.set('2026-03-02T10:30:00.000Z')

      const result = await dataSource.submitQuizAnswers('recorded', { delta: 'delta-a', vertex: 'vertex-a' })

      const expected = {
        lessonId: 'recorded',
        submittedAt: '2026-03-02T10:30:00.000Z',
        correctCount: 1,
        questionCount: 2,
        answers: [
          {
            questionId: 'delta',
            prompt: 'Ile wynosi Δ dla x² − 4x + 4?',
            options: [
              { id: 'delta-a', text: '4' },
              { id: 'delta-b', text: '0' },
              { id: 'delta-c', text: '−4' },
            ],
            chosenOptionId: 'delta-a',
            correctOptionId: 'delta-b',
            correct: false,
          },
          {
            questionId: 'vertex',
            prompt: 'Gdzie leży wierzchołek paraboli y = (x − 2)²?',
            options: [
              { id: 'vertex-a', text: '(2, 0)' },
              { id: 'vertex-b', text: '(−2, 0)' },
            ],
            chosenOptionId: 'vertex-a',
            correctOptionId: 'vertex-a',
            correct: true,
          },
        ],
      }
      expect(result).toEqual(expected)
      expect((await dataSource.getQuiz('recorded')).result).toEqual(expected)
      expect((await dataSource.getLessonNotes('recorded')).quiz).toEqual({ questionCount: 2, taken: true })

      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.getQuizResult('recorded')).toEqual(expected)
    })

    it('the Quiz Result is null until the student takes the Quiz, and survives a reload', async () => {
      const { dataSource, reload } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.getQuizResult('recorded')).toBeNull()

      await dataSource.logInAs('student-ola')
      await dataSource.submitQuizAnswers('recorded', { delta: 'delta-b', vertex: 'vertex-a' })

      const reloaded = reload()
      await reloaded.logInAs('tutor-anna')
      expect(await reloaded.getQuizResult('recorded')).toMatchObject({ correctCount: 2, questionCount: 2 })
    })

    it('a seeded Quiz Result is graded like a submitted one', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          quizResults: [
            { lessonId: 'recorded', submittedAt: '2026-02-24T18:00:00.000Z', answers: { delta: 'delta-c', vertex: 'vertex-b' } },
          ],
        },
      })
      await dataSource.logInAs('tutor-anna')

      const result = await dataSource.getQuizResult('recorded')

      expect(result?.correctCount).toBe(0)
      expect(result?.answers.map((each) => [each.chosenOptionId, each.correct])).toEqual([
        ['delta-c', false],
        ['vertex-b', false],
      ])
    })

    it('only the lesson\'s student submits answers; the tutor only reads the result', async () => {
      const { dataSource } = setUp({ seed })
      const answers = { delta: 'delta-b', vertex: 'vertex-a' }

      await expect(dataSource.submitQuizAnswers('recorded', answers)).rejects.toMatchObject({ code: 'not-logged-in' })
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.submitQuizAnswers('recorded', answers)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('student-kuba')
      await expect(dataSource.submitQuizAnswers('recorded', answers)).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.getQuiz('recorded')).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.getQuizResult('recorded')).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logInAs('tutor-piotr')
      await expect(dataSource.getQuizResult('recorded')).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.getQuizResult('recorded')).toBeNull()
    })

    it('a lesson without a Quiz has nothing to take', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-ola')

      await expect(dataSource.getQuiz('unrecorded')).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.submitQuizAnswers('unrecorded', {})).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.getQuizResult('unrecorded')).rejects.toMatchObject({ code: 'not-found' })
    })

    it('every question needs one of its options as the answer', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-ola')

      await expect(dataSource.submitQuizAnswers('recorded', { delta: 'delta-b' })).rejects.toMatchObject({
        code: 'quiz-answers-incomplete',
      })
      await expect(
        dataSource.submitQuizAnswers('recorded', { delta: 'delta-b', vertex: 'delta-a' }),
      ).rejects.toMatchObject({ code: 'quiz-answers-incomplete' })
      expect((await dataSource.getQuiz('recorded')).result).toBeNull()
    })

    it('a Quiz is taken once', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-ola')
      await dataSource.submitQuizAnswers('recorded', { delta: 'delta-a', vertex: 'vertex-a' })

      await expect(
        dataSource.submitQuizAnswers('recorded', { delta: 'delta-b', vertex: 'vertex-a' }),
      ).rejects.toMatchObject({ code: 'quiz-already-taken' })
      expect((await dataSource.getQuiz('recorded')).result?.correctCount).toBe(1)
    })
  })
}
