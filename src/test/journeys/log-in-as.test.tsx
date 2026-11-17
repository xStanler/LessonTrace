import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { notification, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { createDemoSeed } from '@/data-source/demoSeed'
import { createMemoryPersistence } from '@/data-source/persistence'
import { renderApp } from '@/test/renderApp'

const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna-kowalska', name: 'Anna Kowalska' })],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
  notifications: [
    notification({ id: 'welcome-julia', recipientId: 'student-julia-zielinska' }),
    notification({ id: 'welcome-anna', recipientId: 'tutor-anna-kowalska' }),
  ],
})

describe('log in as…', () => {
  it('logging in as a Student opens the Student Dashboard, and switching to a Tutor opens the Tutor Dashboard', async () => {
    const { user } = renderApp({ seed })

    await user.click(await screen.findByRole('link', { name: 'Zaloguj się' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Zaloguj się jako…' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Julia Zielińska' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Konto: Julia Zielińska' }))
    await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Panel korepetytora' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Konto: Anna Kowalska' })).toBeInTheDocument()
  })

  it('shows a logged-in user a notification bell with the unread count, which drops once read', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))

    await user.click(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' }))
    expect(screen.getByText(/Witaj w LessonTrace!/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Oznacz jako przeczytane' }))

    expect(await screen.findByRole('button', { name: 'Powiadomienia' })).toBeInTheDocument()
  })

  it('logging out turns the user back into a visitor', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))

    await user.click(await screen.findByRole('button', { name: 'Konto: Anna Kowalska' }))
    await user.click(screen.getByRole('button', { name: 'Wyloguj' }))

    expect(await screen.findByRole('link', { name: 'Zaloguj się' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Powiadomienia/ })).not.toBeInTheDocument()
  })

  it('a reload keeps the session and the data', async () => {
    const persistence = createMemoryPersistence()
    const first = renderApp({ seed, persistence, route: '/zaloguj' })
    await first.user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))
    await first.user.click(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' }))
    await first.user.click(screen.getByRole('button', { name: 'Oznacz jako przeczytane' }))
    await screen.findByRole('button', { name: 'Powiadomienia' })
    first.unmount()

    renderApp({ seed, persistence, route: '/panel/uczen' })

    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Powiadomienia' })).toBeInTheDocument()
  })

  it('reset demo data restores the seed and logs out, but keeps the theme', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(screen.getByRole('radio', { name: 'Ciemny' }))
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))
    await user.click(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' }))
    await user.click(screen.getByRole('button', { name: 'Oznacz jako przeczytane' }))
    await screen.findByRole('button', { name: 'Powiadomienia' })

    await user.click(screen.getByRole('button', { name: 'Przywróć dane demonstracyjne' }))

    expect(await screen.findByRole('link', { name: 'Zaloguj się' })).toBeInTheDocument()
    expect(document.documentElement).toHaveClass('dark')
    await user.click(screen.getByRole('link', { name: 'Zaloguj się' }))
    await user.click(await screen.findByRole('button', { name: 'Julia Zielińska' }))
    expect(await screen.findByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })).toBeInTheDocument()
  })

  it('the demo data offers the seeded Tutors and a few Students to log in as', async () => {
    renderApp({ seed: createDemoSeed, route: '/zaloguj' })

    const students = await screen.findByRole('region', { name: 'Uczniowie' })
    const tutors = screen.getByRole('region', { name: 'Korepetytorzy' })
    const studentCount = (await within(students).findAllByRole('button')).length
    expect(studentCount).toBeGreaterThanOrEqual(2)
    expect(studentCount).toBeLessThanOrEqual(3)
    expect(within(students).queryByRole('button', { name: 'Ola Wróbel' })).not.toBeInTheDocument()
    expect(within(tutors).getByRole('button', { name: 'Anna Kowalska' })).toBeInTheDocument()
  })
})
