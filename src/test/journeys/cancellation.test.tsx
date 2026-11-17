import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lesson, lessonRequest, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Julia has two lessons with Anna:
// tomorrow (inside the 2 days) and next Monday.
const TOMORROW = '2026-03-03T16:00:00.000Z'
const NEXT_WEEK = '2026-03-09T16:00:00.000Z'
const tomorrowLesson = lesson({ id: 'tomorrow', tutorId: 'tutor-anna-kowalska', studentId: 'student-julia-zielinska', start: TOMORROW })
const lessons = [
  tomorrowLesson,
  lesson({ id: 'next-week', tutorId: 'tutor-anna-kowalska', studentId: 'student-julia-zielinska', start: NEXT_WEEK }),
]
const parts = {
  tutors: [tutor({ id: 'tutor-anna-kowalska', name: 'Anna Kowalska' })],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
  lessons,
}
const seed = seedWith(parts)

const TOMORROW_TEXT = 'wtorek, 3 marca, 17:00–18:00'
const NEXT_WEEK_TEXT = 'poniedziałek, 9 marca, 17:00–18:00'

type User = ReturnType<typeof renderApp>['user']

async function logInAs(user: User, name: string) {
  await user.click(await screen.findByRole('button', { name }))
}

async function switchUserTo(user: User, current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await user.click(await screen.findByRole('button', { name: next }))
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function lessonItem(sectionName: string, time: string) {
  const section = await screen.findByRole('region', { name: sectionName })
  return within(section).findByRole('listitem', { name: new RegExp(escapeRegExp(time)) })
}

describe('Cancellation', () => {
  it('a student cancels a lesson more than 2 days ahead, and the tutor is notified', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj?powrot=/panel/uczen' })
    await logInAs(user, 'Julia Zielińska')

    const item = await lessonItem('Nadchodzące lekcje', NEXT_WEEK_TEXT)
    await user.click(within(item).getByRole('button', { name: 'Odwołaj lekcję' }))
    expect(within(item).getByText('Lekcja zostanie odwołana, a Anna Kowalska dostanie powiadomienie.')).toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Tak, odwołaj' }))

    const upcoming = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    await waitFor(() => {
      expect(within(upcoming).queryByText(NEXT_WEEK_TEXT)).not.toBeInTheDocument()
    })
    expect(within(upcoming).getByText(TOMORROW_TEXT)).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')
    expect(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })).toBeInTheDocument()
  })

  it('the tutor cancels inside 2 days: a Late Cancellation, shown on their Tutor Profile', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj?powrot=/panel/korepetytor' })
    await logInAs(user, 'Anna Kowalska')

    const item = await lessonItem('Twój grafik', TOMORROW_TEXT)
    await user.click(within(item).getByRole('button', { name: 'Odwołaj lekcję' }))
    expect(within(item).getByText(/to będzie późne odwołanie, widoczne na Twoim profilu/)).toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Tak, odwołaj' }))

    const schedule = screen.getByRole('region', { name: 'Twój grafik' })
    await waitFor(() => {
      expect(within(schedule).queryByText(TOMORROW_TEXT)).not.toBeInTheDocument()
    })
    await user.click(screen.getByRole('link', { name: 'Zobacz swój profil' }))
    expect(await screen.findByText('Późne odwołania: 1')).toBeInTheDocument()
  })

  it('a student asks to cancel inside 2 days, and the tutor approves', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj?powrot=/panel/uczen' })
    await logInAs(user, 'Julia Zielińska')

    const item = await lessonItem('Nadchodzące lekcje', TOMORROW_TEXT)
    expect(within(item).queryByRole('button', { name: 'Odwołaj lekcję' })).not.toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Poproś o odwołanie' }))
    await user.type(within(item).getByLabelText('Wiadomość dla korepetytora (opcjonalnie)'), 'Jestem chora.')
    await user.click(within(item).getByRole('button', { name: 'Wyślij prośbę o odwołanie' }))
    expect(await within(item).findByText('Prośba o odwołanie czeka na odpowiedź korepetytora.')).toBeInTheDocument()

    await switchUserTo(user, 'Julia Zielińska', 'Anna Kowalska')
    const requests = await screen.findByRole('region', { name: 'Prośby o odwołanie lekcji' })
    const received = await within(requests).findByRole('listitem')
    expect(within(received).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(received).getByText(TOMORROW_TEXT)).toBeInTheDocument()
    expect(within(received).getByText('Jestem chora.')).toBeInTheDocument()
    await user.click(within(received).getByRole('button', { name: 'Zgódź się na odwołanie' }))
    expect(await within(requests).findByText('Nie masz oczekujących próśb o odwołanie lekcji.')).toBeInTheDocument()
    const schedule = screen.getByRole('region', { name: 'Twój grafik' })
    expect(within(schedule).queryByText(TOMORROW_TEXT)).not.toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')
    const sent = await screen.findByRole('region', { name: 'Twoje prośby o odwołanie lekcji' })
    expect(await within(sent).findByText('Zaakceptowana')).toBeInTheDocument()
  })

  it('the tutor declines a late-cancellation request with a message, and the lesson stays scheduled', async () => {
    const { user } = renderApp({
      seed: seedWith({
        ...parts,
        lateCancellationRequests: [
          {
            id: 'julia-asks',
            lessonId: 'tomorrow',
            studentId: 'student-julia-zielinska',
            tutorId: 'tutor-anna-kowalska',
            message: null,
            messages: [],
            status: 'pending',
            createdAt: '2026-03-02T08:00:00.000Z',
          },
        ],
      }),
      route: '/zaloguj?powrot=/panel/korepetytor',
    })
    await logInAs(user, 'Anna Kowalska')

    const requests = await screen.findByRole('region', { name: 'Prośby o odwołanie lekcji' })
    const received = await within(requests).findByRole('listitem')
    await user.click(within(received).getByRole('button', { name: 'Odmów' }))
    await user.type(within(received).getByLabelText('Wiadomość dla ucznia (opcjonalnie)'), 'Jutro sprawdzian, nie odpuszczajmy.')
    await user.click(within(received).getByRole('button', { name: 'Odmów odwołania' }))
    expect(await within(requests).findByText('Nie masz oczekujących próśb o odwołanie lekcji.')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')
    const sent = await screen.findByRole('region', { name: 'Twoje prośby o odwołanie lekcji' })
    expect(await within(sent).findByText('Odrzucona')).toBeInTheDocument()
    expect(within(sent).getByText('Jutro sprawdzian, nie odpuszczajmy.')).toBeInTheDocument()
    expect(await lessonItem('Nadchodzące lekcje', TOMORROW_TEXT)).toBeInTheDocument()
  })

  it('from 15 minutes after the start, the tutor marks a No-show, which the student sees too', async () => {
    const { user } = renderApp({ seed, now: '2026-03-03T16:20:00.000Z', route: '/zaloguj?powrot=/panel/korepetytor' })
    await logInAs(user, 'Anna Kowalska')

    const item = await lessonItem('Twój grafik', TOMORROW_TEXT)
    expect(within(item).queryByRole('button', { name: 'Odwołaj lekcję' })).not.toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Oznacz nieobecność ucznia' }))
    await user.click(within(item).getByRole('button', { name: 'Tak, oznacz' }))

    const past = await lessonItem('Minione lekcje', TOMORROW_TEXT)
    expect(within(past).getByText('Nieobecność ucznia')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Julia Zielińska')
    const studentPast = await lessonItem('Minione lekcje', TOMORROW_TEXT)
    expect(within(studentPast).getByText('Nieobecność ucznia')).toBeInTheDocument()
  })

  it('a student cancels a whole Lesson Series: its future lessons disappear', async () => {
    const { user } = renderApp({
      seed: seedWith({
        ...parts,
        lessonRequests: [
          lessonRequest({
            id: 'series-request',
            tutorId: 'tutor-anna-kowalska',
            studentId: 'student-julia-zielinska',
            start: NEXT_WEEK,
            status: 'approved',
            series: { weekday: 1, time: '17:00', firstDate: '2026-03-09', endDate: '2026-03-16' },
          }),
        ],
        bookings: [
          {
            id: 'julia-series',
            kind: 'series',
            tutorId: 'tutor-anna-kowalska',
            studentId: 'student-julia-zielinska',
            lessonRequestId: 'series-request',
            createdAt: '2026-03-01T09:00:00.000Z',
            series: { weekday: 1, time: '17:00', firstDate: '2026-03-09', endDate: '2026-03-16', skippedStarts: [], scheduledThrough: '2026-03-16' },
          },
        ],
        lessons: [
          tomorrowLesson,
          lesson({ id: 'series-1', bookingId: 'julia-series', tutorId: 'tutor-anna-kowalska', studentId: 'student-julia-zielinska', start: NEXT_WEEK }),
          lesson({ id: 'series-2', bookingId: 'julia-series', tutorId: 'tutor-anna-kowalska', studentId: 'student-julia-zielinska', start: '2026-03-16T16:00:00.000Z' }),
        ],
      }),
      route: '/zaloguj?powrot=/panel/uczen',
    })
    await logInAs(user, 'Julia Zielińska')

    const seriesSection = await screen.findByRole('region', { name: 'Twoje cykle lekcji' })
    const series = await within(seriesSection).findByRole('listitem')
    await user.click(within(series).getByRole('button', { name: 'Zakończ cykl' }))
    await user.click(within(series).getByRole('button', { name: 'Tak, zakończ cykl' }))

    expect(await within(seriesSection).findByText('Cykl zakończony')).toBeInTheDocument()
    const upcoming = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    expect(within(upcoming).getAllByRole('listitem')).toHaveLength(1)
    expect(within(upcoming).getByText(TOMORROW_TEXT)).toBeInTheDocument()
  })
})
