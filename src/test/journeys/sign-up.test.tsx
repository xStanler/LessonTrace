import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { offering, seedWith, student, tutor } from '@/data-source/contract/fixtures'
import { renderApp } from '@/test/renderApp'

const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['liceum'], hourlyRate: 100 })],
    }),
  ],
  students: [student({ id: 'student-julia-zielinska', name: 'Julia Zielińska' })],
})

describe('sign-up and tutor onboarding', () => {
  it('signing up as a Tutor with Recording Consent leads into the profile, and the completed profile appears in find-a-tutor', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })

    await user.click(await screen.findByRole('link', { name: 'Załóż konto' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Załóż konto' })).toBeInTheDocument()
    expect(screen.getByText(/nie zmienia ceny lekcji/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Imię i nazwisko'), 'Marek Pietrzak')
    await user.type(screen.getByLabelText('Adres e-mail'), 'marek@example.com')
    await user.type(screen.getByLabelText('Hasło'), 'dobre-haslo-1')
    await user.click(screen.getByRole('radio', { name: /Korepetytor/ }))
    await user.click(screen.getByRole('checkbox', { name: /Zgadzam się na nagrywanie/ }))
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Twój profil' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Konto: Marek Pietrzak' })).toBeInTheDocument()
    const checklist = await screen.findByRole('region', { name: 'Kompletność profilu' })
    expect(await within(checklist).findByText('Zdjęcie: brakuje')).toBeInTheDocument()
    expect(within(checklist).getByText('Opis: brakuje')).toBeInTheDocument()
    expect(within(checklist).getByText('Co najmniej jedna oferta: brakuje')).toBeInTheDocument()
    expect(within(checklist).getByText('Co najmniej jedno okno dostępności: brakuje')).toBeInTheDocument()

    await user.upload(
      screen.getByLabelText('Wybierz zdjęcie'),
      new File(['photo'], 'marek.png', { type: 'image/png' }),
    )
    expect(await within(checklist).findByText('Zdjęcie: gotowe')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Opis'), 'Fizyk z pasją, przygotowuję do matury.')
    await user.click(screen.getByRole('button', { name: 'Zapisz opis' }))
    expect(await within(checklist).findByText('Opis: gotowe')).toBeInTheDocument()

    const offerings = screen.getByRole('region', { name: 'Oferty' })
    await user.click(within(offerings).getByRole('button', { name: 'Dodaj ofertę' }))
    await user.selectOptions(within(offerings).getByLabelText('Przedmiot'), 'Fizyka')
    await user.click(within(offerings).getByRole('checkbox', { name: 'Liceum' }))
    await user.type(within(offerings).getByLabelText('Stawka (zł/h)'), '90')
    await user.click(within(offerings).getByRole('checkbox', { name: '60 min' }))
    await user.click(within(offerings).getByRole('button', { name: 'Zapisz ofertę' }))
    expect(within(await within(offerings).findByRole('list', { name: 'Twoje oferty' })).getByText('Fizyka')).toBeInTheDocument()
    expect(await within(checklist).findByText('Co najmniej jedna oferta: gotowe')).toBeInTheDocument()

    const availability = screen.getByRole('region', { name: 'Dostępność' })
    await user.click(within(availability).getByRole('button', { name: 'Dodaj okno dostępności' }))
    await user.selectOptions(within(availability).getByLabelText('Dzień tygodnia'), 'Środa')
    await user.type(within(availability).getByLabelText('Od'), '16:00')
    await user.type(within(availability).getByLabelText('Do'), '18:00')
    await user.click(within(availability).getByRole('button', { name: 'Zapisz okno' }))
    expect(
      within(await within(availability).findByRole('list', { name: 'Twoje okna dostępności' })).getByText('Środa'),
    ).toBeInTheDocument()

    expect(await within(checklist).findByText(/Profil jest kompletny/)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Znajdź korepetytora' }))
    const results = await screen.findByRole('list', { name: 'Wyniki wyszukiwania' })
    expect(await within(results).findByRole('heading', { name: 'Marek Pietrzak' })).toBeInTheDocument()
  })

  it('an Offering is refused with a message until it has a Level', async () => {
    const { user } = renderApp({ seed, route: '/zaloguj' })
    await user.click(await screen.findByRole('button', { name: 'Anna Kowalska' }))
    await user.click(await screen.findByRole('link', { name: 'Edytuj profil' }))

    const offerings = await screen.findByRole('region', { name: 'Oferty' })
    await user.click(within(offerings).getByRole('button', { name: 'Dodaj ofertę' }))
    await user.type(within(offerings).getByLabelText('Stawka (zł/h)'), '120')
    await user.click(within(offerings).getByRole('checkbox', { name: '90 min' }))
    await user.click(within(offerings).getByRole('button', { name: 'Zapisz ofertę' }))

    expect(await within(offerings).findByRole('alert')).toHaveTextContent('Wybierz co najmniej jeden poziom.')
  })

  it('signing up as a Student without Recording Consent opens the Student Dashboard, and consent can be given later in settings', async () => {
    const { user } = renderApp({ seed, route: '/rejestracja' })

    await user.type(await screen.findByLabelText('Imię i nazwisko'), 'Zofia Mazur')
    await user.type(screen.getByLabelText('Adres e-mail'), 'zofia@example.com')
    await user.type(screen.getByLabelText('Hasło'), 'dobre-haslo-1')
    await user.click(screen.getByRole('radio', { name: /Uczeń/ }))
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel ucznia' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Konto: Zofia Mazur' }))
    await user.click(screen.getByRole('link', { name: 'Ustawienia' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Ustawienia' })).toBeInTheDocument()
    const consent = screen.getByRole('checkbox', { name: /Zgadzam się na nagrywanie/ })
    expect(consent).not.toBeChecked()
    expect(screen.getByText(/nie zmienia ceny lekcji/)).toBeInTheDocument()

    await user.click(consent)

    expect(await screen.findByText('Zapisano: wyrażasz zgodę na nagrywanie.')).toBeInTheDocument()
    expect(consent).toBeChecked()
  })
})
