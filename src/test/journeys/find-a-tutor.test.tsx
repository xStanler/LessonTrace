import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { offering, seedWith, tutor } from '@/data-source/contract/fixtures'
import { createDemoSeed } from '@/data-source/demoSeed'
import { renderApp } from '@/test/renderApp'

const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna-kowalska',
      name: 'Anna Kowalska',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 110 }),
        offering({ subjectId: 'fizyka', levelIds: ['liceum'], hourlyRate: 90 }),
      ],
    }),
    tutor({
      id: 'tutor-piotr-nowak',
      name: 'Piotr Nowak',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['e8'], hourlyRate: 70 })],
    }),
    tutor({
      id: 'tutor-ewa-dabrowska',
      name: 'Ewa Dąbrowska',
      offerings: [offering({ subjectId: 'angielski', levelIds: ['matura'], hourlyRate: 140 })],
    }),
    tutor({ id: 'tutor-incomplete', name: 'Marek Pietrzak', availability: [] }),
  ],
})

async function resultNames() {
  const list = await screen.findByRole('list', { name: 'Wyniki wyszukiwania' })
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

describe('find a tutor', () => {
  it('lists complete tutors as cards with photo, name, Subjects, price and a link to the Tutor Profile', async () => {
    renderApp({ route: '/korepetytorzy', seed })

    expect(await resultNames()).toEqual(['Piotr Nowak', 'Anna Kowalska', 'Ewa Dąbrowska'])
    expect(screen.queryByText('Marek Pietrzak')).not.toBeInTheDocument()

    const card = screen.getByRole('listitem', { name: 'Anna Kowalska' })
    expect(within(card).getByRole('img', { name: 'Zdjęcie: Anna Kowalska' })).toBeInTheDocument()
    expect(within(card).getByText('Matematyka')).toBeInTheDocument()
    expect(within(card).getByText('Fizyka')).toBeInTheDocument()
    expect(within(card).getByText('od 90 zł/h')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: /zobacz profil/i })).toHaveAttribute(
      'href',
      '/korepetytorzy/tutor-anna-kowalska',
    )
  })

  it('arriving from the landing page applies the Subject and Level filters', async () => {
    const { user } = renderApp({ seed })

    await user.selectOptions(await screen.findByLabelText('Przedmiot'), 'Matematyka')
    await user.selectOptions(screen.getByLabelText('Poziom'), 'Matura')
    await user.click(screen.getByRole('button', { name: /szukaj/i }))

    expect(await resultNames()).toEqual(['Anna Kowalska'])
    expect(screen.getByText('110 zł/h')).toBeInTheDocument()
    expect(screen.getByLabelText('Przedmiot')).toHaveDisplayValue('Matematyka')
    expect(screen.getByLabelText('Poziom')).toHaveDisplayValue('Matura')
  })

  it('keeps the price range and sort in the URL, so a shared link shows the same results', async () => {
    const { user, router } = renderApp({ route: '/korepetytorzy', seed })
    await resultNames()

    await user.type(screen.getByLabelText('Cena od (zł/h)'), '80')
    await user.type(screen.getByLabelText('Cena do (zł/h)'), '150')
    await user.selectOptions(screen.getByLabelText('Sortuj'), 'Cena: od najwyższej')

    expect(await resultNames()).toEqual(['Ewa Dąbrowska', 'Anna Kowalska'])
    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('cenaOd')).toBe('80')
    expect(params.get('cenaDo')).toBe('150')
    expect(params.get('sort')).toBe('cena-malejaco')
  })

  it('opening a shared search link restores its filters', async () => {
    renderApp({
      route: '/korepetytorzy?przedmiot=matematyka&cenaDo=120&sort=cena-malejaco',
      seed,
    })

    expect(await resultNames()).toEqual(['Anna Kowalska', 'Piotr Nowak'])
    expect(screen.getByLabelText('Cena do (zł/h)')).toHaveValue(120)
    expect(screen.getByLabelText('Sortuj')).toHaveDisplayValue('Cena: od najwyższej')
  })

  it('shows a clear empty state when nothing matches, with a way to clear the filters', async () => {
    const { user } = renderApp({ route: '/korepetytorzy?przedmiot=chemia', seed })

    expect(
      await screen.findByRole('heading', { name: /nie znaleźliśmy korepetytorów/i }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /wyczyść filtry/i }))

    expect(await resultNames()).toHaveLength(3)
  })

  it('the demo seed offers several tutors to browse', async () => {
    renderApp({ route: '/korepetytorzy', seed: createDemoSeed('2026-03-02T09:00:00.000Z') })

    expect((await resultNames()).length).toBeGreaterThanOrEqual(12)
  })
})
