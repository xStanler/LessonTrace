import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  availabilityWindow,
  lesson,
  lessonRequest,
  offering,
  seedWith,
  student,
  tutor,
} from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Anna teaches Mondays 16:00–20:00.
const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 120, lengths: [60, 90] }),
      ],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
  ],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
})

const PROFILE = '/korepetytorzy/tutor-anna-kowalska'

async function switchUserTo(user: ReturnType<typeof renderApp>['user'], current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

describe('Lesson Request: the tutor answers', () => {
  it('a student requests a lesson, the tutor approves it, and the lesson appears in both schedules', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(PROFILE)}` })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
    await user.selectOptions(within(booking).getByRole('combobox', { name: 'Poziom' }), 'Matura')
    await user.click(within(booking).getByRole('radio', { name: '90 min · 180 zł' }))
    await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    await user.click(within(monday).getByRole('button', { name: '17:00' }))
    await user.click(within(booking).getByRole('button', { name: 'Wyślij prośbę o lekcję' }))
    expect(await within(booking).findByText('Prośba o lekcję wysłana')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')

    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await within(requests).findByRole('listitem')
    await user.click(within(received).getByRole('button', { name: 'Zaakceptuj' }))

    const tutorSchedule = screen.getByRole('region', { name: 'Twój grafik' })
    const tutorLesson = await within(tutorSchedule).findByRole('listitem')
    expect(within(tutorLesson).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(tutorLesson).getByText('Matematyka · Matura')).toBeInTheDocument()
    expect(within(tutorLesson).getByText('poniedziałek, 9 marca, 17:00–18:30')).toBeInTheDocument()
    expect(within(tutorLesson).getByText('90 min · 180 zł')).toBeInTheDocument()
    expect(await within(requests).findByText('Nie masz oczekujących próśb o lekcje.')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')

    expect(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })).toBeInTheDocument()
    const studentSchedule = await screen.findByRole('region', { name: 'Nadchodzące lekcje' })
    const studentLesson = await within(studentSchedule).findByRole('listitem')
    expect(within(studentLesson).getByText('poniedziałek, 9 marca, 17:00–18:30')).toBeInTheDocument()
    expect(within(studentLesson).getByText('Matematyka · Matura')).toBeInTheDocument()

    await user.click(within(studentLesson).getByRole('link', { name: 'Anna Kowalska' }))
    const calendar = await screen.findByRole('region', { name: 'Dostępność' })
    await user.click(within(calendar).getByRole('button', { name: 'Następny tydzień' }))
    const calendarMonday = await within(calendar).findByRole('list', { name: 'poniedziałek, 9 marca' })
    expect(within(calendarMonday).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '16:00–17:00Wolne',
      '17:00–18:30Zajęte',
      '18:30–20:00Wolne',
    ])
    expect(within(calendar).queryByText(/Julia/)).not.toBeInTheDocument()
  })

  it('the tutor declines with a message, and the student sees it next to the declined request', async () => {
    const { user } = renderApp({
      seed: {
        ...seed,
        lessonRequests: [
          lessonRequest({
            id: 'julia-request',
            tutorId: 'tutor-anna-kowalska',
            studentId: 'student-julia-zielinska',
            start: '2026-03-09T16:00:00.000Z',
            message: 'Chcę powtórzyć całki.',
          }),
        ],
      },
      route: '/zaloguj',
    })
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await within(requests).findByRole('listitem')
    expect(within(received).getByText('Chcę powtórzyć całki.')).toBeInTheDocument()
    await user.click(within(received).getByRole('button', { name: 'Odrzuć' }))
    await user.type(
      within(received).getByRole('textbox', { name: 'Wiadomość dla ucznia (opcjonalnie)' }),
      'W tym tygodniu nie dam rady.',
    )
    await user.click(within(received).getByRole('button', { name: 'Odrzuć prośbę' }))
    expect(await within(requests).findByText('Nie masz oczekujących próśb o lekcje.')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')

    const sent = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const declined = await within(sent).findByRole('listitem')
    expect(within(declined).getByText('Odrzucona')).toBeInTheDocument()
    expect(within(declined).getByText('Chcę powtórzyć całki.')).toBeInTheDocument()
    expect(within(declined).getByText('W tym tygodniu nie dam rady.')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Nadchodzące lekcje' })).getByText('Nie masz jeszcze zaplanowanych lekcji.')).toBeInTheDocument()
  })

  it('a lesson whose end has passed shows as completed among past lessons', async () => {
    const { user } = renderApp({
      seed: {
        ...seed,
        // Thursday 26 February, 17:00–18:00 Warsaw: last week.
        lessons: [
          lesson({
            id: 'last-week',
            tutorId: 'tutor-anna-kowalska',
            studentId: 'student-julia-zielinska',
            start: '2026-02-26T16:00:00.000Z',
          }),
        ],
      },
      route: '/zaloguj',
    })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const past = await screen.findByRole('region', { name: 'Minione lekcje' })
    const completed = await within(past).findByRole('listitem')
    expect(within(completed).getByText('czwartek, 26 lutego, 17:00–18:00')).toBeInTheDocument()
    expect(within(completed).getByText('Zakończona')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Nadchodzące lekcje' })).getByText('Nie masz jeszcze zaplanowanych lekcji.')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')
    const tutorPast = await screen.findByRole('region', { name: 'Minione lekcje' })
    expect(within(await within(tutorPast).findByRole('listitem')).getByText('Zakończona')).toBeInTheDocument()
  })
})
