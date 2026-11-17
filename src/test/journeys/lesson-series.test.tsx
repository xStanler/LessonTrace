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

// now = Monday 2 March 2026, 10:00 Warsaw. Anna teaches Mondays 16:00–20:00
// and already teaches Kacper on Monday 23 March, 17:00–18:00.
const seed = seedWith({
  tutors: [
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
    lesson({
      id: 'kacper-lesson',
      tutorId: 'tutor-anna-kowalska',
      studentId: 'student-kacper-szymanski',
      offeringId: 'tutor-anna-kowalska-offering-1',
      levelId: 'matura',
      start: '2026-03-23T16:00:00.000Z',
    }),
  ],
})

const PROFILE = '/korepetytorzy/tutor-anna-kowalska'

async function switchUserTo(user: ReturnType<typeof renderApp>['user'], current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

describe('Lesson Series', () => {
  it('a student requests a weekly series, the tutor approves it with a clashing date skipped, and both dashboards show the series', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(PROFILE)}` })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
    await user.click(within(booking).getByRole('radio', { name: 'Cykl cotygodniowy' }))
    await user.click(within(booking).getByRole('radio', { name: 'Do wybranego dnia' }))
    await user.type(within(booking).getByLabelText('Data ostatniej lekcji'), '2026-03-30')
    await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    await user.click(within(monday).getByRole('button', { name: '17:00' }))
    expect(within(booking).getByText('Co tydzień: poniedziałek, 17:00–18:00')).toBeInTheDocument()
    await user.click(within(booking).getByRole('button', { name: 'Wyślij prośbę o cykl lekcji' }))
    expect(await within(booking).findByText('Prośba o cykl lekcji wysłana')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')

    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    // The request's own item comes first; its clashing dates are nested in it.
    const [received] = await within(requests).findAllByRole('listitem')
    expect(within(received).getByText('Cykl cotygodniowy')).toBeInTheDocument()
    expect(within(received).getByText('Od 9 marca 2026 do 30 marca 2026')).toBeInTheDocument()
    const clashes = within(received).getByRole('list', { name: 'Terminy kolidujące z Twoimi lekcjami' })
    expect(within(clashes).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'poniedziałek, 23 marca, 17:00–18:00',
    ])
    await user.click(within(received).getByRole('button', { name: 'Zaakceptuj bez kolidujących terminów' }))

    const tutorSeries = screen.getByRole('region', { name: 'Cykle lekcji' })
    const series = await within(tutorSeries).findByRole('listitem')
    expect(within(series).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(series).getByText('Co tydzień: poniedziałek, 17:00–18:00')).toBeInTheDocument()
    expect(within(series).getByText('Zaplanowane lekcje: 3')).toBeInTheDocument()
    expect(within(series).getByText('Pominięte terminy: poniedziałek, 23 marca, 17:00–18:00')).toBeInTheDocument()
    const schedule = screen.getByRole('region', { name: 'Twój grafik' })
    await within(schedule).findByText('poniedziałek, 30 marca, 17:00–18:00')
    expect(within(schedule).getAllByText('Julia Zielińska')).toHaveLength(3)

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')

    const studentSeries = await screen.findByRole('region', { name: 'Twoje cykle lekcji' })
    const own = await within(studentSeries).findByRole('listitem')
    expect(within(own).getByRole('link', { name: 'Anna Kowalska' })).toBeInTheDocument()
    expect(within(own).getByText('Od 9 marca 2026 do 30 marca 2026')).toBeInTheDocument()
    expect(within(own).getByText('Następna lekcja: poniedziałek, 9 marca, 17:00–18:00')).toBeInTheDocument()
    const upcoming = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    expect(await within(upcoming).findByText('poniedziałek, 16 marca, 17:00–18:00')).toBeInTheDocument()
  })
})
