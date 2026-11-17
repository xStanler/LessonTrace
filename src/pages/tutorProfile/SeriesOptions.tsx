import { useId, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { SeriesChoice } from './seriesChoice'
import { formatWeeks } from '@/app/format'
import { BOOKING_HORIZON_WEEKS } from '@/domain/policy'

/** One-time lesson or weekly Lesson Series, with an end date or until cancelled. */
export function SeriesOptions({
  choice,
  onChange,
}: {
  choice: SeriesChoice
  onChange: (choice: SeriesChoice) => void
}) {
  const endDateId = useId()
  const name = useId()

  return (
    <div className="grid gap-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Rodzaj rezerwacji</legend>
        <div className="flex flex-wrap gap-2">
          <Option
            name={`${name}-kind`}
            checked={!choice.weekly}
            onSelect={() => {
              onChange({ ...choice, weekly: false })
            }}
          >
            Jednorazowa lekcja
          </Option>
          <Option
            name={`${name}-kind`}
            checked={choice.weekly}
            onSelect={() => {
              onChange({ ...choice, weekly: true })
            }}
          >
            Cykl cotygodniowy
          </Option>
        </div>
      </fieldset>

      {choice.weekly && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Koniec cyklu</legend>
          <div className="flex flex-wrap gap-2">
            <Option
              name={`${name}-ending`}
              checked={choice.ending === 'until-cancelled'}
              onSelect={() => {
                onChange({ ...choice, ending: 'until-cancelled' })
              }}
            >
              Do odwołania
            </Option>
            <Option
              name={`${name}-ending`}
              checked={choice.ending === 'on-date'}
              onSelect={() => {
                onChange({ ...choice, ending: 'on-date' })
              }}
            >
              Do wybranego dnia
            </Option>
          </div>
          {choice.ending === 'on-date' && (
            <div className="mt-3 grid gap-1.5 sm:max-w-56">
              <label htmlFor={endDateId} className="text-sm font-medium">
                Data ostatniej lekcji
              </label>
              <Input
                id={endDateId}
                type="date"
                value={choice.endDate}
                onChange={(event) => {
                  onChange({ ...choice, endDate: event.target.value })
                }}
              />
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            {`Lekcje odbywają się co tydzień w tym samym dniu i o tej samej godzinie co pierwsza. Pierwsza lekcja musi przypaść w ciągu ${formatWeeks(BOOKING_HORIZON_WEEKS)}.`}
          </p>
        </fieldset>
      )}
    </div>
  )
}

function Option({
  name,
  checked,
  onSelect,
  children,
}: {
  name: string
  checked: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <label
      className={cn(
        'flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
        checked ? 'border-primary bg-primary/10' : 'hover:bg-muted',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="accent-primary" />
      {children}
    </label>
  )
}
