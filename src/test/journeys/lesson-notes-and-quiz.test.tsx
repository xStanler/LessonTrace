import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lesson, lessonNotes, quiz, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw.
const seed = seedWith({
  tutors: [
    tutor({ id: 'tutor-anna-kowalska', name: 'Anna Kowalska' }),
    tutor({ id: 'tutor-piotr-nowak', name: 'Piotr Nowak', recordingConsent: false }),
  ],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
  lessons: [
    // Monday 23 February, 17:00–18:00 Warsaw: recorded.
    lesson({
      id: 'recorded',
      tutorId: 'tutor-anna-kowalska',
      studentId: 'student-julia-zielinska',
      start: '2026-02-23T16:00:00.000Z',
    }),
    // Wednesday 25 February, 17:00–18:00 Warsaw: Piotr has no Recording Consent.
    lesson({
      id: 'unrecorded',
      tutorId: 'tutor-piotr-nowak',
      studentId: 'student-julia-zielinska',
      start: '2026-02-25T16:00:00.000Z',
    }),
  ],
  lessonNotes: [lessonNotes({ lessonId: 'recorded' })],
  quizzes: [quiz({ lessonId: 'recorded' })],
})

async function switchUserTo(user: ReturnType<typeof renderApp>['user'], current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

async function pastLessonWith(tutorOrStudent: string) {
  const past = await screen.findByRole('region', { name: 'Minione lekcje' })
  const items = await within(past).findAllByRole('listitem')
  const item = items.find((each) => within(each).queryByText(tutorOrStudent) !== null)
  if (item === undefined) throw new Error(`No past lesson with ${tutorOrStudent}`)
  return item
}

describe('Lesson Notes, Quiz and Quiz Result', () => {
  it('a student reads the Lesson Notes and takes the Quiz, then the tutor sees the Quiz Result', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    await user.click(within(await pastLessonWith('Anna Kowalska')).getByRole('link', { name: 'Notatki z lekcji' }))
    expect(await screen.findByRole('heading', { name: 'Notatki z lekcji' })).toBeInTheDocument()
    expect(screen.getByText('Powtórzyliśmy funkcję kwadratową.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Najważniejsze wzory' })).toBeInTheDocument()
    expect(screen.getByText('Δ = b² − 4ac')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Rozwiąż quiz' }))
    const delta = await screen.findByRole('radiogroup', { name: 'Ile wynosi Δ dla x² − 4x + 4?' })
    await user.click(within(delta).getByRole('radio', { name: '4' }))
    const vertex = screen.getByRole('radiogroup', { name: 'Gdzie leży wierzchołek paraboli y = (x − 2)²?' })
    await user.click(within(vertex).getByRole('radio', { name: '(2, 0)' }))
    await user.click(screen.getByRole('button', { name: 'Wyślij odpowiedzi' }))
    expect(await screen.findByText('Wynik: 1 z 2 poprawnych odpowiedzi')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')

    await user.click(within(await pastLessonWith('Julia Zielińska')).getByRole('link', { name: 'Wynik quizu' }))
    expect(await screen.findByRole('heading', { name: 'Wynik quizu' })).toBeInTheDocument()
    expect(screen.getByText('Wynik: 1 z 2 poprawnych odpowiedzi')).toBeInTheDocument()
    const answers = within(screen.getByRole('list', { name: 'Odpowiedzi' })).getAllByRole('listitem')
    expect(within(answers[0]).getByText('Ile wynosi Δ dla x² − 4x + 4?')).toBeInTheDocument()
    expect(within(answers[0]).getByText('Odpowiedź ucznia: 4')).toBeInTheDocument()
    expect(within(answers[0]).getByText('Źle')).toBeInTheDocument()
    expect(within(answers[0]).getByText('Poprawna odpowiedź: 0')).toBeInTheDocument()
    expect(within(answers[1]).getByText('Odpowiedź ucznia: (2, 0)')).toBeInTheDocument()
    expect(within(answers[1]).getByText('Dobrze')).toBeInTheDocument()
  })

  it('a past lesson that was not recorded shows that it has no Lesson Notes, and why', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const unrecorded = await pastLessonWith('Piotr Nowak')
    expect(within(unrecorded).queryByRole('link', { name: 'Quiz' })).not.toBeInTheDocument()
    await user.click(within(unrecorded).getByRole('link', { name: 'Notatki z lekcji' }))

    expect(await screen.findByText('Brak notatek do tej lekcji')).toBeInTheDocument()
    expect(screen.getByText(/nie była nagrywana/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Rozwiąż quiz' })).not.toBeInTheDocument()
  })
})
