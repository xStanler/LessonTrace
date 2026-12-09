import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createDemoSeed } from '@/data-source/demoSeed'
import { renderApp } from '@/test/renderApp'

// The demo data, built from the clock's now. By default now is Monday
// 2 March 2026, 10:00 Warsaw.

type User = ReturnType<typeof renderApp>['user']

async function logInAs(user: User, name: string) {
  await user.click(await screen.findByRole('button', { name }))
}

async function switchUserTo(user: User, current: string, next: string) {
  await user.click(screen.getByRole('button', { name: `Konto: ${current}` }))
  await user.click(screen.getByRole('link', { name: 'Zmień użytkownika' }))
  await logInAs(user, next)
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** The list item in `region` whose accessible name mentions `text`. */
async function itemWith(region: HTMLElement, text: string | RegExp) {
  const name = typeof text === 'string' ? new RegExp(escapeRegExp(text)) : text
  return within(region).findByRole('listitem', { name })
}

describe('demo walkthrough', () => {
  it('a student persona can see every flow at once: an upcoming lesson to join, a pending request, a Counter-proposal, a Reschedule Proposal, a Lesson Series, Lesson Notes and Reviews', async () => {
    const { user } = renderApp({ seed: createDemoSeed, route: '/zaloguj' })
    await logInAs(user, 'Julia Zielińska')

    const upcoming = await screen.findByRole('region', { name: 'Nadchodzące lekcje' })
    const nextLesson = await itemWith(upcoming, 'środa, 4 marca, 17:00–18:00')
    expect(within(nextLesson).getByText('Anna Kowalska')).toBeInTheDocument()
    expect(within(nextLesson).getByRole('link', { name: 'Dołącz do lekcji' })).toBeInTheDocument()

    const requests = screen.getByRole('region', { name: 'Twoje prośby o lekcje' })
    const pending = await itemWith(requests, 'Agnieszka Zielińska')
    expect(within(pending).getByText('Oczekuje na odpowiedź')).toBeInTheDocument()
    const countered = await itemWith(requests, 'Katarzyna Wiśniewska')
    expect(within(countered).getByText('Propozycja innego terminu')).toBeInTheDocument()
    expect(within(countered).getByRole('button', { name: 'Przyjmij termin' })).toBeInTheDocument()

    const proposals = screen.getByRole('region', { name: 'Propozycje zmiany terminu' })
    const proposal = await itemWith(proposals, 'Magdalena Kamińska')
    expect(within(proposal).getByText('Czeka na odpowiedź')).toBeInTheDocument()
    expect(within(proposal).getByRole('button', { name: 'Przyjmij nowy termin' })).toBeInTheDocument()

    const series = screen.getByRole('region', { name: 'Twoje cykle lekcji' })
    const weekly = await itemWith(series, 'Anna Kowalska')
    expect(within(weekly).getByText('Następna lekcja: środa, 4 marca, 17:00–18:00')).toBeInTheDocument()

    const past = screen.getByRole('region', { name: 'Minione lekcje' })
    expect((await within(past).findAllByRole('link', { name: /Notatki/ })).length).toBeGreaterThan(0)

    const reviews = screen.getByRole('region', { name: 'Twoje opinie' })
    expect(await within(reviews).findByRole('link', { name: 'Magdalena Kamińska' })).toBeInTheDocument()
  })

  it('tutor personas have requests and Reschedule Proposals to answer', async () => {
    const { user } = renderApp({ seed: createDemoSeed, route: '/zaloguj' })
    await logInAs(user, 'Anna Kowalska')

    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const incoming = await itemWith(requests, 'Aleksandra Mazur')
    expect(within(incoming).getByRole('button', { name: 'Zaakceptuj' })).toBeInTheDocument()
    const series = screen.getByRole('region', { name: 'Cykle lekcji' })
    expect(await within(series).findByText('Julia Zielińska')).toBeInTheDocument()
    const lateCancellations = screen.getByRole('region', { name: 'Prośby o odwołanie lekcji' })
    const late = await itemWith(lateCancellations, 'Aleksandra Mazur')
    expect(within(late).getByRole('button', { name: 'Zgódź się na odwołanie' })).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Michał Lewandowski')
    const proposals = await screen.findByRole('region', { name: 'Propozycje zmiany terminu' })
    const proposal = await itemWith(proposals, 'Aleksandra Mazur')
    expect(within(proposal).getByRole('button', { name: 'Przyjmij nowy termin' })).toBeInTheDocument()
  })

  it('the demo dates follow the clock, so the demo always looks current', async () => {
    // Tuesday 17 November 2026, 12:00 Warsaw.
    const { user } = renderApp({ seed: createDemoSeed, now: '2026-11-17T11:00:00.000Z', route: '/zaloguj' })
    await logInAs(user, 'Julia Zielińska')

    const series = await screen.findByRole('region', { name: 'Twoje cykle lekcji' })
    expect(await within(series).findByText('Następna lekcja: środa, 18 listopada, 17:00–18:00')).toBeInTheDocument()
    const upcoming = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    expect(await within(upcoming).findByText('czwartek, 19 listopada, 15:00–16:00')).toBeInTheDocument()
  })

  it('reset demo data brings back the seeded requests after the demo changed them', async () => {
    const { user } = renderApp({ seed: createDemoSeed, route: '/zaloguj' })
    await logInAs(user, 'Julia Zielińska')
    const requests = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const pending = await itemWith(requests, 'Agnieszka Zielińska')
    await user.click(within(pending).getByRole('button', { name: 'Wycofaj prośbę' }))
    expect(await within(pending).findByText('Wycofana')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Przywróć dane demonstracyjne' }))
    await user.click(await screen.findByRole('link', { name: 'Zaloguj się' }))
    await logInAs(user, 'Julia Zielińska')

    const restored = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    expect(within(await itemWith(restored, 'Agnieszka Zielińska')).getByText('Oczekuje na odpowiedź')).toBeInTheDocument()
  })

  it('landing → search → Tutor Profile → Lesson Request → the tutor’s Counter-proposal → accepted → the lesson is in both schedules', async () => {
    const { user } = renderApp({ seed: createDemoSeed })

    await user.selectOptions(await screen.findByLabelText('Przedmiot'), 'Matematyka')
    await user.selectOptions(screen.getByLabelText('Poziom'), 'Matura')
    await user.click(screen.getByRole('button', { name: /szukaj/i }))
    const results = await screen.findByRole('list', { name: 'Wyniki wyszukiwania' })
    const anna = await within(results).findByRole('listitem', { name: 'Anna Kowalska' })
    await user.click(within(anna).getByRole('link', { name: /zobacz profil/i }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Kowalska' })).toBeInTheDocument()

    // A visitor picks a time and is asked to log in first.
    const pickSaturday = async () => {
      const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
      const saturday = await within(booking).findByRole('group', { name: 'sobota, 7 marca' })
      await user.click(within(saturday).getByRole('button', { name: '11:00' }))
      return booking
    }
    await pickSaturday()
    await logInAs(user, 'Kacper Szymański')
    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Kowalska' })).toBeInTheDocument()

    const booking = await screen.findByRole('region', { name: 'Zarezerwuj lekcję' })
    await user.selectOptions(within(booking).getByRole('combobox', { name: 'Poziom' }), 'Matura')
    await user.click(within(booking).getByRole('radio', { name: '60 min · 110 zł' }))
    await pickSaturday()
    await user.click(within(booking).getByRole('button', { name: 'Wyślij prośbę o lekcję' }))
    expect(await within(booking).findByText('Prośba o lekcję wysłana')).toBeInTheDocument()

    await switchUserTo(user, 'Kacper Szymański', 'Anna Kowalska')
    const requests = await screen.findByRole('region', { name: 'Prośby o lekcje' })
    const received = await itemWith(requests, 'Kacper Szymański')
    expect(within(received).getByText('sobota, 7 marca, 11:00–12:00')).toBeInTheDocument()
    await user.click(within(received).getByRole('button', { name: 'Zaproponuj inny termin' }))
    const date = within(received).getByLabelText('Data')
    await user.clear(date)
    await user.type(date, '2026-03-14')
    const time = within(received).getByLabelText('Godzina')
    await user.clear(time)
    await user.type(time, '10:00')
    await user.click(within(received).getByRole('button', { name: 'Wyślij propozycję' }))
    expect(await within(received).findByText('Czeka na odpowiedź ucznia')).toBeInTheDocument()

    await switchUserTo(user, 'Anna Kowalska', 'Kacper Szymański')
    const sent = await screen.findByRole('region', { name: 'Twoje prośby o lekcje' })
    const countered = await itemWith(sent, 'Anna Kowalska')
    expect(within(countered).getByText('Proponowany termin: sobota, 14 marca, 10:00–11:00')).toBeInTheDocument()
    await user.click(within(countered).getByRole('button', { name: 'Przyjmij termin' }))
    expect(await within(countered).findByText('Zaakceptowana')).toBeInTheDocument()

    const schedule = screen.getByRole('region', { name: 'Nadchodzące lekcje' })
    const booked = await itemWith(schedule, 'sobota, 14 marca, 10:00–11:00')
    expect(within(booked).getByText('Anna Kowalska')).toBeInTheDocument()

    await switchUserTo(user, 'Kacper Szymański', 'Anna Kowalska')
    const tutorSchedule = await screen.findByRole('region', { name: 'Twój grafik' })
    const tutorBooked = await itemWith(tutorSchedule, 'sobota, 14 marca, 10:00–11:00')
    expect(within(tutorBooked).getByText('Kacper Szymański')).toBeInTheDocument()
  })

  it('an unknown address shows a page with a way back instead of a dead end', async () => {
    const { user } = renderApp({ seed: createDemoSeed, route: '/nie-ma-takiej-strony' })

    expect(await screen.findByRole('heading', { level: 1, name: 'Ten ślad urywa się tutaj' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Wróć na stronę główną' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/wiedza zostaje/i)
  })

  it('sign up as a tutor → complete the profile → appears in search among the demo tutors', async () => {
    const { user } = renderApp({ seed: createDemoSeed, route: '/rejestracja' })

    await user.type(await screen.findByLabelText('Imię i nazwisko'), 'Marta Wilk')
    await user.type(screen.getByLabelText('Adres e-mail'), 'marta@example.com')
    await user.type(screen.getByLabelText('Hasło'), 'dobre-haslo-1')
    await user.click(screen.getByRole('radio', { name: /Korepetytor/ }))
    await user.click(screen.getByRole('checkbox', { name: /Zgadzam się na nagrywanie/ }))
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))

    const checklist = await screen.findByRole('region', { name: 'Kompletność profilu' })
    await user.upload(screen.getByLabelText('Wybierz zdjęcie'), new File(['photo'], 'marta.png', { type: 'image/png' }))
    expect(await within(checklist).findByText('Zdjęcie: gotowe')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Opis'), 'Biolożka, przygotowuję do matury.')
    await user.click(screen.getByRole('button', { name: 'Zapisz opis' }))
    expect(await within(checklist).findByText('Opis: gotowe')).toBeInTheDocument()

    const offerings = screen.getByRole('region', { name: 'Oferty' })
    await user.click(within(offerings).getByRole('button', { name: 'Dodaj ofertę' }))
    await user.selectOptions(within(offerings).getByLabelText('Przedmiot'), 'Chemia')
    await user.click(within(offerings).getByRole('checkbox', { name: 'Matura' }))
    await user.type(within(offerings).getByLabelText('Stawka (zł/h)'), '90')
    await user.click(within(offerings).getByRole('checkbox', { name: '60 min' }))
    await user.click(within(offerings).getByRole('button', { name: 'Zapisz ofertę' }))
    expect(await within(checklist).findByText('Co najmniej jedna oferta: gotowe')).toBeInTheDocument()

    const availability = screen.getByRole('region', { name: 'Dostępność' })
    await user.click(within(availability).getByRole('button', { name: 'Dodaj okno dostępności' }))
    await user.selectOptions(within(availability).getByLabelText('Dzień tygodnia'), 'Czwartek')
    await user.type(within(availability).getByLabelText('Od'), '16:00')
    await user.type(within(availability).getByLabelText('Do'), '19:00')
    await user.click(within(availability).getByRole('button', { name: 'Zapisz okno' }))
    expect(await within(checklist).findByText(/Profil jest kompletny/)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Znajdź korepetytora' }))
    await user.selectOptions(await screen.findByLabelText('Przedmiot'), 'Chemia')
    const results = await screen.findByRole('list', { name: 'Wyniki wyszukiwania' })
    expect(await within(results).findByRole('heading', { name: 'Marta Wilk' })).toBeInTheDocument()
    expect(within(results).getByRole('heading', { name: 'Michał Lewandowski' })).toBeInTheDocument()
  })
})
