import { useId } from 'react'

/**
 * The Recording Consent checkbox, with what it means and the promise that
 * withdrawing it never changes the price. Used at sign-up and in settings.
 */
export function RecordingConsentField({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()

  return (
    <div className="flex gap-3 rounded-lg border bg-card p-4 text-card-foreground">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={`${id}-note`}
        onChange={(event) => {
          onChange(event.target.checked)
        }}
        className="mt-0.5 size-4 shrink-0 accent-primary"
      />
      <div>
        <label htmlFor={id} className="font-medium">
          Zgadzam się na nagrywanie moich lekcji i ich przetwarzanie przez AI
        </label>
        <p id={`${id}-note`} className="mt-1 text-sm text-muted-foreground">
          Dzięki temu po lekcji powstają notatki z lekcji i quiz. Lekcja jest
          nagrywana tylko wtedy, gdy zgodę wyrazili i uczeń, i korepetytor.
          Zgodę możesz zmienić w każdej chwili w ustawieniach.{' '}
          <strong className="font-medium text-foreground">
            Brak zgody lub jej wycofanie nie zmienia ceny lekcji.
          </strong>
        </p>
      </div>
    </div>
  )
}
