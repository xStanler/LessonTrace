import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  availabilityWindow,
  lesson,
  offering,
  seedWith,
  student,
  tutor,
} from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Both tutors teach Mondays 16:00–20:00.
const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-katarzyna-wisniewska',
      name: 'Katarzyna Wiśniewska',
      recordingConsent: false,
      offerings: [offering({ subjectId: 'angielski', levelIds: ['matura'], hourlyRate: 100, lengths: [60] })],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['matura'], hourlyRate: 120, lengths: [60] })],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
  ],
  students: [
    student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper-szymanski', name: 'Kacper Szymański' }),
  ],
  lessons: [
    // Monday 9 March, 17:00–18:00 Warsaw.
    lesson({
      id: 'lesson-julia-anna',
      tutorId: 'tutor-anna-kowalska',
      studentId: 'student-julia-zielinska',
      start: '2026-03-09T16:00:00.000Z',
    }),
  ],
})

const NOT_RECORDED = 'Ta lekcja nie będzie nagrywana'

async function logInAs(user: ReturnType<typeof renderApp>['user'], name: string) {
  await user.click(await screen.findByRole('button', { name }))
}

async function switchUser(user: ReturnType<typeof renderApp>['user'], from: string, to: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${from}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await logInAs(user, to)
}

describe('Recording Consent warnings', () => {
  it('booking with a tutor without Recording Consent warns the student, and the tutor sees the warning on the request', async () => {
    const profile = '/korepetytorzy/tutor-katarzyna-wisniewska'
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(profile)}` })
    await logInAs(user, 'Julia Zielińska')

    const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
    const warning = await within(booking).findByRole('note', { name: NOT_RECORDED })
    expect(within(warning).getByText(/nie będzie notatek ani quizu/)).toBeInTheDocument()
    expect(within(warning).getByText(/Cena się nie zmienia/)).toBeInTheDocument()

    await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    await user.click(within(monday).getByRole('button', { name: '17:00' }))
    await user.click(within(booking).getByRole('button', { name: 'Wyślij prośbę o lekcję' }))
    expect(await within(booking).findByText('Prośba o lekcję wysłana')).toBeInTheDocument()

    await switchUser(user, 'Julia Zielińska', 'Katarzyna Wiśniewska')
    const incoming = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await within(incoming).findByRole('listitem')
    expect(within(received).getByRole('note', { name: NOT_RECORDED })).toBeInTheDocument()
  })

})

describe('lesson room', () => {
  it('after the student withdraws Recording Consent, both sides are warned on the upcoming lesson and in its room', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await logInAs(user, 'Julia Zielińska')

    const upcoming = await screen.findByRole('region', { name: 'Nadchodzące lekcje' })
    const lessonItem = await within(upcoming).findByRole('listitem')
    expect(within(lessonItem).queryByRole('note', { name: NOT_RECORDED })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Konto: Julia Zielińska' }))
    await user.click(screen.getByRole('link', { name: 'Ustawienia' }))
    await user.click(await screen.findByRole('checkbox', { name: /Zgadzam się na nagrywanie/ }))
    expect(await screen.findByText('Zapisano: nie wyrażasz zgody na nagrywanie.')).toBeInTheDocument()

    await switchUser(user, 'Julia Zielińska', 'Anna Kowalska')
    const schedule = await screen.findByRole('region', { name: 'Twój grafik' })
    const scheduled = await within(schedule).findByRole('listitem')
    expect(within(scheduled).getByRole('note', { name: NOT_RECORDED })).toBeInTheDocument()

    await user.click(within(scheduled).getByRole('link', { name: 'Dołącz do lekcji' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Pokój lekcji' })).toBeInTheDocument()
    expect(screen.getByText('Julia Zielińska')).toBeInTheDocument()
    expect(screen.getByRole('note', { name: NOT_RECORDED })).toBeInTheDocument()
  })

  it('a user who is not the lesson’s tutor or student can’t enter its room', async () => {
    const { user, router } = renderApp({ seed, route: '/zaloguj' })
    await logInAs(user, 'Kacper Szymański')
    await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })

    await router.navigate('/lekcje/lesson-julia-anna/pokoj')
    expect(await screen.findByRole('heading', { level: 1, name: 'Pokój lekcji' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie znaleźliśmy')
    expect(screen.queryByText('Anna Kowalska')).not.toBeInTheDocument()
  })
})
