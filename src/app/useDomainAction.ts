import { useState } from 'react'
import { isDomainError, type DomainErrorCode } from '@/domain/errors'

/**
 * Runs a DataSource change for a form: remembers whether it is in progress
 * and the DomainError code it was refused with, if any.
 */
export function useDomainAction() {
  const [error, setError] = useState<DomainErrorCode | null>(null)
  const [pending, setPending] = useState(false)

  /** Resolves to true when the change went through. */
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setPending(true)
    setError(null)
    try {
      await action()
      return true
    } catch (caught: unknown) {
      if (!isDomainError(caught)) throw caught
      setError(caught.code)
      return false
    } finally {
      setPending(false)
    }
  }

  return { error, pending, run, clearError: () => { setError(null) } }
}
