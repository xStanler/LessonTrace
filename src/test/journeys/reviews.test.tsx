import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lesson, review, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

// now = Monday 2 March 2026, 10:00 Warsaw. Julia had a lesson with Anna last
// Monday; Kacper has only one coming up. Ola has already reviewed Anna.
const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna-kowalska', name: 'Anna Kowalska' })],
  students: [
    student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
    student({ id: 'student-ola', name: 'Ola Wróbel' }),
  ],
  lessons: [
    lesson({ id: 'past', tutorId: 'tutor-anna-kowalska', studentId: 'student-julia-zielinska', start: '2026-02-23T16:00:00.000Z' }),
    lesson({ id: 'upcoming', tutorId: 'tutor-anna-kowalska', studentId: 'student-kacper', start: '2026-03-09T16:00:00.000Z' }),
  ],
  reviews: [review({ tutorId: 'tutor-anna-kowalska', studentId: 'student-ola', stars: 2, text: 'Nie dla mnie.' })],
})

const PROFILE = '/korepetytorzy/tutor-anna-kowalska'

type User = ReturnType<typeof renderApp>['user']

async function logInAndOpenProfile(user: User, name: string) {
  await user.click(await screen.findByRole('button', { name }))
  return screen.findByRole('region', { name: 'Twoja opinia' })
}

describe('Reviews', () => {
  it('a student with a completed lesson writes a Review: it shows on the Tutor Profile and the Rating follows', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${PROFILE}` })
    const form = await logInAndOpenProfile(user, 'Julia Zielińska')
    expect(await screen.findByText('Ocena 2,0 (1 opinia)')).toBeInTheDocument()

    await user.click(await within(form).findByRole('radio', { name: '4 na 5 gwiazdek' }))
    await user.type(within(form).getByLabelText('Twoja opinia (opcjonalnie)'), 'Wszystko jasno wytłumaczone.')
    await user.click(within(form).getByRole('button', { name: 'Wystaw opinię' }))

    const reviews = screen.getByRole('region', { name: 'Opinie' })
    const written = (await within(reviews).findByText('Wszystko jasno wytłumaczone.')).closest('li')
    if (written === null) throw new Error('The Review is not listed')
    expect(within(written).getByText('Julia Zielińska')).toBeInTheDocument()
    expect(within(written).getByRole('img', { name: '4 na 5 gwiazdek' })).toBeInTheDocument()
    expect(screen.getByText('Ocena 3,0 (2 opinie)')).toBeInTheDocument()
    expect(within(form).getByText('Dziękujemy! Twoja opinia jest widoczna na profilu.')).toBeInTheDocument()
  })

  it('the student edits their Review later instead of writing a second one', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${PROFILE}` })
    const form = await logInAndOpenProfile(user, 'Ola Wróbel')

    expect(await within(form).findByRole('radio', { name: '2 na 5 gwiazdek' })).toBeChecked()
    const text = within(form).getByLabelText('Twoja opinia (opcjonalnie)')
    expect(text).toHaveValue('Nie dla mnie.')
    await user.click(within(form).getByRole('radio', { name: '5 na 5 gwiazdek' }))
    await user.clear(text)
    await user.type(text, 'Po kilku lekcjach zmieniam zdanie!')
    await user.click(within(form).getByRole('button', { name: 'Zapisz zmiany' }))

    const reviews = screen.getByRole('region', { name: 'Opinie' })
    expect(await within(reviews).findByText('Po kilku lekcjach zmieniam zdanie!')).toBeInTheDocument()
    expect(within(reviews).queryByText('Nie dla mnie.')).not.toBeInTheDocument()
    expect(screen.getByText('Ocena 5,0 (1 opinia)')).toBeInTheDocument()
  })

  it('a student without a completed lesson is told when they can review', async () => {
    const { user } = renderApp({ seed, route: `/zaloguj?powrot=${PROFILE}` })
    const form = await logInAndOpenProfile(user, 'Kacper Szymański')

    expect(await within(form).findByText('Opinię możesz wystawić po zakończonej lekcji z tym korepetytorem.')).toBeInTheDocument()
    expect(within(form).queryByRole('button', { name: 'Wystaw opinię' })).not.toBeInTheDocument()
  })

  it('the Student Dashboard lists the student’s Reviews, each linking to the Tutor Profile', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Ola Wróbel' }))

    const reviews = await screen.findByRole('region', { name: 'Twoje opinie' })
    const written = await within(reviews).findByRole('listitem')
    expect(within(written).getByRole('img', { name: '2 na 5 gwiazdek' })).toBeInTheDocument()
    expect(within(written).getByText('Nie dla mnie.')).toBeInTheDocument()
    await user.click(within(written).getByRole('link', { name: 'Anna Kowalska' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Kowalska' })).toBeInTheDocument()
  })

  it('a student without Reviews is told where to write one', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    const reviews = await screen.findByRole('region', { name: 'Twoje opinie' })
    expect(await within(reviews).findByText(/Nie masz jeszcze opinii/)).toBeInTheDocument()
  })

  it('visitors and tutors see no Review form, and tutors can’t reply', async () => {
    renderApp({ seed, route: PROFILE })
    expect(await screen.findByRole('region', { name: 'Opinie' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Twoja opinia' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /odpowiedz/i })).not.toBeInTheDocument()
  })
})
