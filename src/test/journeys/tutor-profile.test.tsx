import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  availabilityWindow,
  certificate,
  lesson,
  offering,
  review,
  seedWith,
  student,
  tutor,
} from '@/data-source/contract/fixtures'
import { createDemoSeed } from '@/data-source/demoSeed'
import { renderApp } from '@/test/renderApp'

// now: Monday 2 March 2026, 10:00 in Warsaw.
const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      bio: 'Matematyczka z 10-letnim doświadczeniem.',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 110, lengths: [60, 90] }),
      ],
      availability: [
        availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' }),
        availabilityWindow({ weekday: 4, start: '16:00', end: '19:00' }),
      ],
    }),
    tutor({
      id: 'tutor-piotr-nowak',
      name: 'Piotr Nowak',
      offerings: [offering({ subjectId: 'matematyka', hourlyRate: 70 })],
    }),
  ],
  students: [
    student({ id: 'student-ola', name: 'Ola Wróbel' }),
    student({ id: 'student-kuba', name: 'Kuba Lis' }),
  ],
  certificates: [
    certificate({
      id: 'cert-mgr',
      tutorId: 'tutor-anna-kowalska',
      name: 'Magister matematyki',
      issuer: 'Uniwersytet Warszawski',
      year: 2014,
      fileUrl: 'data:image/svg+xml,mgr',
    }),
  ],
  reviews: [
    review({ tutorId: 'tutor-anna-kowalska', studentId: 'student-ola', stars: 5, text: 'Zdałam maturę na 92%!' }),
    review({ tutorId: 'tutor-anna-kowalska', studentId: 'student-kuba', stars: 4 }),
  ],
  lessons: [
    // Thursday 5 March, 17:00–18:00 in Warsaw.
    lesson({ id: 'l1', tutorId: 'tutor-anna-kowalska', studentId: 'student-ola', start: '2026-03-05T16:00:00.000Z' }),
    lesson({ id: 'l2', tutorId: 'tutor-anna-kowalska', start: '2026-02-23T15:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
  ],
})

async function openAnnasProfileFromSearch() {
  const app = renderApp({ route: '/korepetytorzy', seed })
  await app.user.click(await screen.findByRole('link', { name: 'Zobacz profil: Anna Kowalska' }))
  await screen.findByRole('heading', { level: 1, name: 'Anna Kowalska' })
  return app
}

describe('Tutor Profile', () => {
  it('opens from a search result and shows the photo, bio, Offerings, Rating and Late Cancellation count', async () => {
    await openAnnasProfileFromSearch()

    expect(screen.getByRole('img', { name: 'Zdjęcie: Anna Kowalska' })).toBeInTheDocument()
    expect(screen.getByText('Matematyczka z 10-letnim doświadczeniem.')).toBeInTheDocument()

    const offerings = screen.getByRole('region', { name: 'Oferta' })
    expect(within(offerings).getByText('Matematyka')).toBeInTheDocument()
    const levels = within(offerings).getByRole('list', { name: 'Poziomy' })
    expect(within(levels).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Liceum',
      'Matura',
    ])
    expect(within(offerings).getByText('110 zł/h')).toBeInTheDocument()
    expect(within(offerings).getByText('60 min · 90 min')).toBeInTheDocument()

    expect(screen.getByText('Ocena 4,5 (2 opinie)')).toBeInTheDocument()
    expect(screen.getByText('Późne odwołania: 1')).toBeInTheDocument()
  })

  it('shows Reviews with the student’s name, stars and text', async () => {
    await openAnnasProfileFromSearch()

    const reviews = within(screen.getByRole('region', { name: 'Opinie' })).getAllByRole('listitem')
    expect(reviews).toHaveLength(2)
    expect(within(reviews[0] ?? document.body).getByText('Ola Wróbel')).toBeInTheDocument()
    expect(within(reviews[0] ?? document.body).getByRole('img', { name: '5 na 5 gwiazdek' })).toBeInTheDocument()
    expect(within(reviews[0] ?? document.body).getByText('Zdałam maturę na 92%!')).toBeInTheDocument()
  })

  it('reveals a Certificate’s file with the "show certificate" button', async () => {
    const { user } = await openAnnasProfileFromSearch()

    const certificates = screen.getByRole('region', { name: 'Certyfikaty' })
    expect(within(certificates).getByText('Magister matematyki')).toBeInTheDocument()
    expect(within(certificates).getByText('Uniwersytet Warszawski · 2014')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Certyfikat: Magister matematyki' })).not.toBeInTheDocument()

    await user.click(within(certificates).getByRole('button', { name: 'Pokaż certyfikat' }))

    expect(screen.getByRole('img', { name: 'Certyfikat: Magister matematyki' })).toHaveAttribute(
      'src',
      'data:image/svg+xml,mgr',
    )
    expect(within(certificates).getByRole('button', { name: 'Ukryj certyfikat' })).toBeInTheDocument()
  })

  it('shows free and booked times in the weekly calendar without saying who booked', async () => {
    await openAnnasProfileFromSearch()

    const calendar = await screen.findByRole('region', { name: 'Dostępność' })
    const thursday = await within(calendar).findByRole('list', { name: 'czwartek, 5 marca' })
    expect(within(thursday).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '16:00–17:00Wolne',
      '17:00–18:00Zajęte',
      '18:00–19:00Wolne',
    ])
    expect(within(calendar).queryByText(/Ola Wróbel/)).not.toBeInTheDocument()
  })

  it('pages the calendar week by week within 8 weeks from today', async () => {
    const { user } = await openAnnasProfileFromSearch()
    const calendar = await screen.findByRole('region', { name: 'Dostępność' })

    expect(await within(calendar).findByText('2 marca – 8 marca 2026')).toBeInTheDocument()
    expect(within(calendar).getByRole('button', { name: 'Poprzedni tydzień' })).toBeDisabled()

    await user.click(within(calendar).getByRole('button', { name: 'Następny tydzień' }))
    expect(await within(calendar).findByText('9 marca – 15 marca 2026')).toBeInTheDocument()
    expect(within(calendar).getByRole('list', { name: 'poniedziałek, 9 marca' })).toHaveTextContent(
      '16:00–20:00Wolne',
    )

    for (const week of [
      '16 marca – 22 marca 2026',
      '23 marca – 29 marca 2026',
      '30 marca – 5 kwietnia 2026',
      '6 kwietnia – 12 kwietnia 2026',
      '13 kwietnia – 19 kwietnia 2026',
      '20 kwietnia – 26 kwietnia 2026',
      '27 kwietnia – 3 maja 2026',
    ]) {
      await user.click(within(calendar).getByRole('button', { name: 'Następny tydzień' }))
      expect(await within(calendar).findByText(week)).toBeInTheDocument()
    }
    expect(within(calendar).getByRole('button', { name: 'Następny tydzień' })).toBeDisabled()
  })

  it('says so when the tutor does not exist', async () => {
    renderApp({ route: '/korepetytorzy/tutor-nobody', seed })

    expect(
      await screen.findByRole('heading', { name: 'Nie znaleźliśmy tego korepetytora' }),
    ).toBeInTheDocument()
  })

  it('search can sort by Rating, best first, and cards show the Rating', async () => {
    const { user } = renderApp({ route: '/korepetytorzy', seed })

    await user.selectOptions(await screen.findByLabelText('Sortuj'), 'Najlepiej oceniani')

    const list = await screen.findByRole('list', { name: 'Wyniki wyszukiwania' })
    const names = within(list).getAllByRole('heading').map((heading) => heading.textContent)
    expect(names).toEqual(['Anna Kowalska', 'Piotr Nowak'])
    expect(within(list).getByText('Ocena 4,5 (2 opinie)')).toBeInTheDocument()
    expect(within(list).getByText('Brak opinii')).toBeInTheDocument()
  })

  it('the demo seed gives tutors Certificates and Reviews', async () => {
    renderApp({
      route: '/korepetytorzy/tutor-anna-kowalska',
      seed: createDemoSeed('2026-03-02T09:00:00.000Z'),
    })

    const certificates = await screen.findByRole('region', { name: 'Certyfikaty' })
    expect(within(certificates).getAllByRole('button', { name: 'Pokaż certyfikat' }).length).toBeGreaterThan(0)
    expect(within(screen.getByRole('region', { name: 'Opinie' })).getAllByRole('listitem').length).toBeGreaterThan(0)
  })
})
