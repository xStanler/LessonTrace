import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/renderApp'

describe('landing page', () => {
  it('explains LessonTrace in Polish', async () => {
    renderApp()

    expect(
      await screen.findByRole('heading', { level: 1 }),
    ).toHaveTextContent(/wiedza zostaje/i)
    for (const step of [
      'Znajdź korepetytora',
      'Ucz się na żywo',
      'Dostań notatki i quiz',
    ]) {
      expect(screen.getByRole('heading', { name: step })).toBeInTheDocument()
    }
  })

  it('searching by Subject and Level opens find-a-tutor with both in the URL', async () => {
    const { user, router } = renderApp()

    await user.selectOptions(
      await screen.findByLabelText('Przedmiot'),
      'Matematyka',
    )
    await user.selectOptions(screen.getByLabelText('Poziom'), 'Matura')
    await user.click(screen.getByRole('button', { name: /szukaj/i }))

    expect(
      await screen.findByRole('heading', { name: /znajdź korepetytora/i }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/korepetytorzy')
    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('przedmiot')).toBe('matematyka')
    expect(params.get('poziom')).toBe('matura')
  })
})
