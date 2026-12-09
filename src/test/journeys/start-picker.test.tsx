import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { availabilityWindow, offering, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Anna teaches Mondays 16:00–20:00
// and Wednesdays 10:00–13:00, so next week has two days with free times.
const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['matura'], hourlyRate: 120, lengths: [60] })],
      availability: [
        availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' }),
        availabilityWindow({ weekday: 3, start: '10:00', end: '13:00' }),
      ],
    }),
  ],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
})

const PROFILE = '/korepetytorzy/tutor-anna-kowalska'

/** Logs in as Julia, opens Anna's booking form and moves to next week. */
async function openNextWeek() {
  const { user } = renderApp({ seed, route: `/zaloguj?powrot=${encodeURIComponent(PROFILE)}` })
  await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))
  const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
  await user.click(within(booking).getByRole('button', { name: 'Następny tydzień' }))
  return { user, booking }
}

afterEach(() => {
  vi.unstubAllGlobals()
  // Only the phone test gives elements a scrollTo; jsdom has none.
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo')
})

describe('start time picker', () => {
  it('on desktop, shows one day at a time with its times grouped by part of the day', async () => {
    const { user, booking } = await openNextWeek()

    // The week's first day with times is chosen; days without times can't be.
    const days = within(booking).getByRole('radiogroup', { name: 'Dzień' })
    expect(await within(days).findByRole('radio', { name: 'poniedziałek, 9 marca' })).toBeChecked()
    expect(within(days).getByRole('radio', { name: 'wtorek, 10 marca' })).toBeDisabled()
    const monday = within(booking).getByRole('group', { name: 'poniedziałek, 9 marca' })
    expect(within(monday).getByRole('group', { name: 'Popołudnie' })).toHaveTextContent('16:00')
    expect(within(monday).getByRole('group', { name: 'Wieczór' })).toHaveTextContent('17:00')

    await user.click(within(days).getByRole('radio', { name: 'środa, 11 marca' }))
    const wednesday = within(booking).getByRole('group', { name: 'środa, 11 marca' })
    expect(within(booking).queryByRole('group', { name: 'poniedziałek, 9 marca' })).not.toBeInTheDocument()
    const morning = within(wednesday).getByRole('group', { name: 'Rano' })
    await user.click(within(morning).getByRole('button', { name: '11:00' }))

    expect(within(morning).getByRole('button', { name: '11:00' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(booking).getByText('środa, 11 marca, 11:00–12:00')).toBeInTheDocument()
  })

  it('on a phone, picks a time with the wheel and the confirm button', async () => {
    // A narrow screen: the desktop media query doesn't match.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }))
    // jsdom doesn't scroll: move the wheel and report the scroll ourselves.
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: function (this: HTMLElement, options?: ScrollToOptions) {
        this.scrollTop = options?.top ?? 0
        fireEvent.scroll(this)
      },
    })
    const { user, booking } = await openNextWeek()

    const monday = await within(booking).findByRole('group', { name: 'poniedziałek, 9 marca' })
    const wheel = within(monday).getByRole('listbox', { name: 'Godzina rozpoczęcia' })
    expect(within(monday).getByRole('button', { name: 'Wybierz 16:00' })).toBeInTheDocument()

    // Turning the wheel only highlights a time; nothing is picked yet.
    wheel.focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(within(wheel).getByRole('option', { name: '16:30' })).toHaveAttribute('aria-selected', 'true')
    expect(within(booking).getByText('Wybierz godzinę rozpoczęcia powyżej.')).toBeInTheDocument()

    await user.click(within(monday).getByRole('button', { name: 'Wybierz 16:30' }))

    expect(within(booking).getByText('poniedziałek, 9 marca, 16:30–17:30')).toBeInTheDocument()
    expect(within(monday).getByRole('button', { name: 'Wybrano 16:30' })).toBeInTheDocument()
  })
})
