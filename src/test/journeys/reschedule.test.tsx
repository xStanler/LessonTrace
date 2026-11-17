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

// now = Monday 2 March 2026, 10:00 Warsaw. Anna teaches Mondays 16:00–20:00,
// and Julia has a lesson with her on Monday 9 March, 17:00–18:00.
const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['matura'], hourlyRate: 120, lengths: [60] })],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
  ],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
  lessons: [
    lesson({
      id: 'julia-lesson',
      tutorId: 'tutor-anna-kowalska',
      studentId: 'student-julia-zielinska',
      offeringId: 'tutor-anna-kowalska-offering-1',
      levelId: 'matura',
      price: 120,
      start: '2026-03-09T16:00:00.000Z',
    }),
  ],
})

async function switchUserTo(user: ReturnType<typeof renderApp>['user'], current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

describe('Reschedule Proposals', () => {
  it('a student proposes a new time for a lesson, the tutor accepts it, and the lesson moves in both schedules', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent('/panel/uczen')}` })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const upcoming = await screen.findByRole('region', { name: 'Nadchodzące lekcje' })
    const studentLesson = await within(upcoming).findByRole('listitem')
    await user.click(within(studentLesson).getByRole('button', { name: 'Zaproponuj inny termin' }))
    const form = within(studentLesson).getByRole('form', { name: 'Nowy termin lekcji' })
    expect(within(form).getByLabelText('Dzień')).toHaveValue('2026-03-09')
    await user.selectOptions(await within(form).findByRole('combobox', { name: 'Godzina' }), '18:00')
    await user.type(within(form).getByLabelText('Wiadomość (opcjonalnie)'), 'Wcześniej mam trening.')
    await user.click(within(form).getByRole('button', { name: 'Wyślij propozycję' }))
    expect(
      await within(studentLesson).findByText('Proponowany nowy termin: poniedziałek, 9 marca, 18:00–19:00. Czeka na odpowiedź.'),
    ).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')

    const proposals = await screen.findByRole('region', { name: 'Propozycje zmiany terminu' })
    const received = await within(proposals).findByRole('listitem')
    expect(within(received).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(received).getByText('Obecny termin: poniedziałek, 9 marca, 17:00–18:00')).toBeInTheDocument()
    expect(within(received).getByText('Nowy termin: poniedziałek, 9 marca, 18:00–19:00')).toBeInTheDocument()
    expect(within(received).getByText('Wcześniej mam trening.')).toBeInTheDocument()
    await user.click(within(received).getByRole('button', { name: 'Przyjmij nowy termin' }))

    expect(await within(received).findByText('Przyjęta')).toBeInTheDocument()
    const schedule = screen.getByRole('region', { name: 'Twój grafik' })
    expect(await within(schedule).findByText('poniedziałek, 9 marca, 18:00–19:00')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')

    expect(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })).toBeInTheDocument()
    const studentSchedule = await screen.findByRole('region', { name: 'Nadchodzące lekcje' })
    expect(await within(studentSchedule).findByText('poniedziałek, 9 marca, 18:00–19:00')).toBeInTheDocument()
  })
})
