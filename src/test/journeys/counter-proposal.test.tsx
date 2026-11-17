import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  availabilityWindow,
  lessonRequest,
  offering,
  seedWith,
  student,
  tutor,
} from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Anna teaches Mondays 16:00–20:00.
const seed = {
  ...seedWith({
    tutors: [
      tutor({
        id: 'tutor-anna-kowalska',
        name: 'Anna Kowalska',
        offerings: [offering({ subjectId: 'matematyka', levelIds: ['liceum'], hourlyRate: 120, lengths: [60] })],
        availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
      }),
    ],
    students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
  }),
  // Julia asked for Monday 9 March, 17:00–18:00 Warsaw.
  lessonRequests: [
    lessonRequest({
      id: 'julia-request',
      tutorId: 'tutor-anna-kowalska',
      studentId: 'student-julia-zielinska',
      start: '2026-03-09T16:00:00.000Z',
      price: 120,
    }),
  ],
}

async function switchUserTo(user: ReturnType<typeof renderApp>['user'], current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

describe('Lesson Request: Counter-proposals and withdrawing', () => {
  it('the tutor proposes another time, the student accepts it, and the lesson is booked at the new time', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await within(requests).findByRole('listitem')
    await user.click(within(received).getByRole('button', { name: 'Zaproponuj inny termin' }))
    const date = within(received).getByLabelText('Data')
    await user.clear(date)
    await user.type(date, '2026-03-10')
    const time = within(received).getByLabelText('Godzina')
    await user.clear(time)
    await user.type(time, '18:00')
    await user.type(within(received).getByRole('textbox', { name: 'Wiadomość dla ucznia (opcjonalnie)' }), 'Może we wtorek?')
    await user.click(within(received).getByRole('button', { name: 'Wyślij propozycję' }))

    expect(await within(received).findByText('Czeka na odpowiedź ucznia')).toBeInTheDocument()
    expect(within(received).getByText('Proponowany termin: wtorek, 10 marca, 18:00–19:00')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')

    const sent = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const countered = await within(sent).findByRole('listitem')
    expect(within(countered).getByText('Propozycja innego terminu')).toBeInTheDocument()
    expect(within(countered).getByText('Proponowany termin: wtorek, 10 marca, 18:00–19:00')).toBeInTheDocument()
    expect(within(countered).getByText('Może we wtorek?')).toBeInTheDocument()
    await user.click(within(countered).getByRole('button', { name: 'Przyjmij termin' }))

    expect(await within(countered).findByText('Zaakceptowana')).toBeInTheDocument()
    const schedule = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    const booked = await within(schedule).findByRole('listitem')
    expect(within(booked).getByText('wtorek, 10 marca, 18:00–19:00')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')
    const tutorSchedule = await screen.findByRole('region', { name: 'Twój grafik' })
    expect(within(await within(tutorSchedule).findByRole('listitem')).getByText('wtorek, 10 marca, 18:00–19:00')).toBeInTheDocument()
  })

  it('the student declines the Counter-proposal, and the tutor can still approve the original time', async () => {
    const { user } = renderApp({
      seed: {
        ...seed,
        lessonRequests: seed.lessonRequests.map((each) => ({
          ...each,
          status: 'countered' as const,
          counterProposal: { start: '2026-03-10T17:00:00.000Z', sentAt: '2026-03-02T09:00:00.000Z' },
        })),
      },
      route: '/zaloguj',
    })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const sent = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const countered = await within(sent).findByRole('listitem')
    await user.click(within(countered).getByRole('button', { name: 'Odrzuć termin' }))
    expect(await within(countered).findByText('Propozycja terminu odrzucona')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')
    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const back = await within(requests).findByRole('listitem')
    expect(within(back).getByText('Uczeń odrzucił Twoją propozycję. Zaakceptuj albo odrzuć pierwotny termin.')).toBeInTheDocument()
    await user.click(within(back).getByRole('button', { name: 'Zaakceptuj' }))

    const schedule = screen.getByRole('region', { name: 'Twój grafik' })
    expect(within(await within(schedule).findByRole('listitem')).getByText('poniedziałek, 9 marca, 17:00–18:00')).toBeInTheDocument()
  })

  it('the student withdraws a pending request', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const sent = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const pending = await within(sent).findByRole('listitem')
    await user.click(within(pending).getByRole('button', { name: 'Wycofaj prośbę' }))

    expect(await within(pending).findByText('Wycofana')).toBeInTheDocument()
    expect(within(pending).queryByRole('button', { name: 'Wycofaj prośbę' })).not.toBeInTheDocument()
  })
})
