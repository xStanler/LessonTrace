import { errorMessage } from '@/app/errorMessages'
import type { DomainErrorCode } from '@/domain/errors'

/** The Polish message for a refused change, announced to screen readers. */
export function FormError({ code }: { code: DomainErrorCode | null }) {
  if (code === null) return null
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      {errorMessage(code)}
    </p>
  )
}
