import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createMemoryThemeStorage, renderApp } from '@/test/renderApp'

const html = document.documentElement

describe('light and dark mode', () => {
  it('with no saved choice, follows the system setting and its live changes', async () => {
    const { colourScheme } = renderApp({ prefersDark: true })
    await screen.findByRole('heading', { level: 1 })

    expect(html).toHaveClass('dark')

    colourScheme.setPrefersDark(false)
    expect(html).not.toHaveClass('dark')

    colourScheme.setPrefersDark(true)
    expect(html).toHaveClass('dark')
  })

  it('choosing Ciemny in the header switch makes the app dark, and the choice survives a reload', async () => {
    const themeStorage = createMemoryThemeStorage()
    const { user, unmount } = renderApp({ themeStorage, prefersDark: false })

    expect(screen.getByRole('radio', { name: 'Systemowy' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Ciemny' }))
    expect(html).toHaveClass('dark')

    unmount()
    renderApp({ themeStorage, prefersDark: false })

    expect(html).toHaveClass('dark')
    expect(screen.getByRole('radio', { name: 'Ciemny' })).toBeChecked()
  })

  it('Jasny overrides a dark system setting until Systemowy is chosen again', async () => {
    const { user, colourScheme } = renderApp({ prefersDark: true })

    await user.click(screen.getByRole('radio', { name: 'Jasny' }))
    expect(html).not.toHaveClass('dark')
    colourScheme.setPrefersDark(false)
    colourScheme.setPrefersDark(true)
    expect(html).not.toHaveClass('dark')

    await user.click(screen.getByRole('radio', { name: 'Systemowy' }))
    expect(html).toHaveClass('dark')
  })
})
