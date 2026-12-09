import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna-kowalska', name: 'Anna Kowalska' })],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
})

type User = ReturnType<typeof renderApp>['user']

async function signUp(user: User, email: string, password: string) {
  await user.type(await screen.findByLabelText('Imię i nazwisko'), 'Zofia Mazur')
  await user.type(screen.getByLabelText('Adres e-mail'), email)
  await user.type(screen.getByLabelText('Hasło'), password)
  await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
}

async function logOut(user: User, name: string) {
  await user.click(await screen.findByRole('button', { name: `Konto: ${name}` }))
  await user.click(screen.getByRole('button', { name: 'Wyloguj' }))
  await screen.findByRole('link', { name: 'Zaloguj się' })
}

async function logIn(user: User, email: string, password: string) {
  await user.click(screen.getByRole('link', { name: 'Zaloguj się' }))
  await user.type(await screen.findByLabelText('Adres e-mail'), email)
  await user.type(screen.getByLabelText('Hasło'), password)
  await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
}

describe('e-mail and password accounts', () => {
  it('someone who signed up logs out and back in with their e-mail and password, not with a wrong one', async () => {
    const { user } = renderApp({ seed, route: '/rejestracja' })
    await signUp(user, 'zofia@example.com', 'moje-haslo-1')
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()
    await logOut(user, 'Zofia Mazur')

    await logIn(user, 'zofia@example.com', 'inne-haslo-1')
    expect(await screen.findByRole('alert')).toHaveTextContent('Nieprawidłowy e-mail lub hasło.')

    await user.clear(screen.getByLabelText('Hasło'))
    await user.type(screen.getByLabelText('Hasło'), 'moje-haslo-1')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Konto: Zofia Mazur' })).toBeInTheDocument()
  })

  it('sign-up explains a taken e-mail and a short password', async () => {
    const { user } = renderApp({ seed, route: '/rejestracja' })

    await signUp(user, 'Julia.Zielinska@example.com', 'moje-haslo-1')
    expect(await screen.findByRole('alert')).toHaveTextContent('Konto z tym adresem e-mail już istnieje.')

    await user.clear(screen.getByLabelText('Adres e-mail'))
    await user.type(screen.getByLabelText('Adres e-mail'), 'zofia@example.com')
    await user.clear(screen.getByLabelText('Hasło'))
    await user.type(screen.getByLabelText('Hasło'), 'krotkie')
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Hasło musi mieć co najmniej 8 znaków.')
  })

  it('a demo account logs in through the form with the password the page shows', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    const demoPassword = (await screen.findByText('lekcja-demo')).textContent

    expect(screen.getByText('anna.kowalska@example.com')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Adres e-mail'), 'anna.kowalska@example.com')
    await user.type(screen.getByLabelText('Hasło'), demoPassword)
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Panel korepetytora' })).toBeInTheDocument()
  })

  it('the password can be changed in settings, and only the new one works afterwards', async () => {
    const { user } = renderApp({ seed, route: '/rejestracja' })
    await signUp(user, 'zofia@example.com', 'stare-haslo-1')
    await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })
    await user.click(screen.getByRole('button', { name: 'Konto: Zofia Mazur' }))
    await user.click(screen.getByRole('link', { name: 'Ustawienia' }))

    const panel = await screen.findByRole('region', { name: 'Logowanie' })
    expect(await within(panel).findByText('zofia@example.com')).toBeInTheDocument()
    await user.type(within(panel).getByLabelText('Obecne hasło'), 'stare-haslo-1')
    await user.type(within(panel).getByLabelText('Nowe hasło'), 'nowe-haslo-1')
    await user.click(within(panel).getByRole('button', { name: 'Zmień hasło' }))
    expect(await within(panel).findByText('Zapisano nowe hasło.')).toBeInTheDocument()

    await logOut(user, 'Zofia Mazur')
    await logIn(user, 'zofia@example.com', 'stare-haslo-1')
    expect(await screen.findByRole('alert')).toHaveTextContent('Nieprawidłowy e-mail lub hasło.')
    await user.clear(screen.getByLabelText('Hasło'))
    await user.type(screen.getByLabelText('Hasło'), 'nowe-haslo-1')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()
  })
})
