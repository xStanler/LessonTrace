import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { availabilityWindow, offering, seedWith, student, tutor } from '@/data-source/contract/fixtures'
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

async function bookingSection() {
  return screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
}

describe('Lesson Request: student side', () => {
  it('a visitor who picks a start time is sent to log in, and comes back to the Tutor Profile', async () => {
    const { user } = renderApp({ seed, route: PROFILE })

    const booking = await bookingSection()
    await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    await user.click(within(monday).getByRole('button', { name: '17:00' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Zaloguj się jako…' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Julia Zielińska' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Kowalska' })).toBeInTheDocument()
    expect(within(await bookingSection()).getByRole('button', { name: 'Wyślij prośbę o lekcję' })).toBeInTheDocument()
  })

  it('a student sends a Lesson Request and sees it pending; the tutor is notified and sees it in the Tutor Dashboard', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(PROFILE)}` })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const booking = await bookingSection()
    await user.selectOptions(within(booking).getByRole('combobox', { name: 'Poziom' }), 'Matura')
    await user.click(within(booking).getByRole('radio', { name: '90 min · 180 zł' }))
    await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    await user.click(within(monday).getByRole('button', { name: '17:00' }))
    expect(within(booking).getByText('poniedziałek, 9 marca, 17:00–18:30')).toBeInTheDocument()
    await user.type(
      within(booking).getByRole('textbox', { name: 'Wiadomość dla korepetytora (opcjonalnie)' }),
      'Chcę powtórzyć całki.',
    )
    await user.click(within(booking).getByRole('button', { name: 'Wyślij prośbę o lekcję' }))

    expect(await within(booking).findByText('Prośba o lekcję wysłana')).toBeInTheDocument()
    await user.click(within(booking).getByRole('link', { name: 'Przejdź do panelu ucznia' }))

    const pending = await screen.findByRole('region', { name: 'Oczekujące prośby o lekcje' })
    const sent = await within(pending).findByRole('listitem')
    expect(within(sent).getByText('Anna Kowalska')).toBeInTheDocument()
    expect(within(sent).getByText('Matematyka · Matura')).toBeInTheDocument()
    expect(within(sent).getByText('poniedziałek, 9 marca, 17:00–18:30')).toBeInTheDocument()
    expect(within(sent).getByText('90 min · 180 zł')).toBeInTheDocument()
    expect(within(sent).getByText('Oczekuje na odpowiedź')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Konto: Julia Zielińska' }))
    await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    expect(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })).toBeInTheDocument()
    const incoming = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await within(incoming).findByRole('listitem')
    expect(within(received).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(received).getByText('poniedziałek, 9 marca, 17:00–18:30')).toBeInTheDocument()
    expect(within(received).getByText('Chcę powtórzyć całki.')).toBeInTheDocument()
  })

  it('a tutor looking at a Tutor Profile is told only students can request lessons', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(PROFILE)}` })
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    const booking = await bookingSection()
    expect(within(booking).getByText('Prośby o lekcje mogą wysyłać tylko uczniowie.')).toBeInTheDocument()
    expect(within(booking).queryByRole('button', { name: 'Wyślij prośbę o lekcję' })).not.toBeInTheDocument()
  })
})
