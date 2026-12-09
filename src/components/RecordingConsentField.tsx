import { useId } from 'react'

/**
 * The Recording Consent switch, with what it means and the promise that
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
    <div className="flex items-start justify-between gap-6">
      <div>
        <label htmlFor={id} className="font-semibold">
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
      {/* A real checkbox, drawn as a switch: the knob slides when it changes. */}
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={`${id}-note`}
        onChange={(event) => {
          onChange(event.target.checked)
        }}
        className="relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-muted shadow-[inset_0_0_0_1px_var(--border)] transition-colors duration-200 outline-none before:absolute before:top-1 before:left-1 before:size-5 before:rounded-full before:bg-card before:shadow-sm before:transition-transform before:duration-200 before:ease-[cubic-bezier(0.22,1,0.36,1)] checked:bg-primary checked:shadow-none checked:before:translate-x-5 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      />
    </div>
  )
}
