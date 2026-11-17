import { useId, useState, type SubmitEvent } from 'react'
import { CalendarClock } from 'lucide-react'
import { useDataSource } from '@/app/dataSourceContext'
import { formatLessonTime, formatTime, formatWeeks, localDateValue } from '@/app/format'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import type { RescheduleProposalView, RescheduleTarget } from '@/domain/reschedule'
import type { Role } from '@/domain/tutors'
import { BOOKING_HORIZON_WEEKS } from '@/domain/policy'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

function sameTarget(a: RescheduleTarget, b: RescheduleTarget): boolean {
  return a.kind === 'lesson'
    ? b.kind === 'lesson' && a.lessonId === b.lessonId
    : b.kind === 'skipped-series-date' &&
        a.bookingId === b.bookingId &&
        a.skippedStart === b.skippedStart
}

/**
 * Proposing a new time for a lesson or a skipped series date: a button that
 * opens the form, or, while a proposal waits for an answer, what it is.
 */
export function RescheduleAction({
  target,
  originalStart,
  length,
  proposals,
  side,
  label = 'Zaproponuj inny termin',
  onProposed,
}: {
  target: RescheduleTarget
  originalStart: string
  length: number
  proposals: RescheduleProposalView[] | null
  side: Role
  label?: string
  onProposed: () => void
}) {
  const [open, setOpen] = useState(false)
  if (proposals === null) return null

  const pending = proposals.find(
    (each) => each.status === 'pending' && sameTarget(each.target, target),
  )
  if (pending !== undefined) {
    const time = formatLessonTime(pending.start, length)
    return (
      <p className="mt-2 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
        {pending.proposedBy === side
          ? `Proponowany nowy termin: ${time}. Czeka na odpowiedź.`
          : `Otrzymano propozycję nowego terminu: ${time}. Odpowiedz w sekcji „Propozycje zmiany terminu”.`}
      </p>
    )
  }

  if (!open) {
    return (
      <Button
        size="sm"
        variant="outline"
        className="mt-3 mr-2"
        onClick={() => {
          setOpen(true)
        }}
      >
        <CalendarClock aria-hidden />
        {label}
      </Button>
    )
  }

  return (
    <RescheduleForm
      target={target}
      originalStart={originalStart}
      onSent={() => {
        setOpen(false)
        onProposed()
      }}
      onCancel={() => {
        setOpen(false)
      }}
    />
  )
}

/** A day, one of the starts the DataSource offers on it, and an optional message. */
function RescheduleForm({
  target,
  originalStart,
  onSent,
  onCancel,
}: {
  target: RescheduleTarget
  originalStart: string
  onSent: () => void
  onCancel: () => void
}) {
  const dataSource = useDataSource()
  const headingId = useId()
  const dateId = useId()
  const timeId = useId()
  const messageId = useId()
  const [date, setDate] = useState(() => localDateValue(originalStart))
  const [start, setStart] = useState('')
  const [message, setMessage] = useState('')
  const loadedStarts = useDataSourceQuery(
    (ds) => ds.getRescheduleStarts({ target, date }),
    [target, date],
  )
  // A date that can't be used has no starts.
  const starts =
    loadedStarts.status === 'loading' ? null : loadedOrNull(loadedStarts) ?? []
  const { error, pending, run } = useDomainAction()
  const chosen = starts?.includes(start) ? start : ''

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const sent = await run(() => dataSource.proposeReschedule({ target, start: chosen, message }))
    if (sent) onSent()
  }

  return (
    <form
      aria-labelledby={headingId}
      className="mt-3 grid gap-2 rounded-lg border bg-card p-3 text-card-foreground"
      onSubmit={(event) => void send(event)}
    >
      <p id={headingId} className="font-medium">
        Nowy termin lekcji
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={dateId} className="text-sm font-medium">
            Dzień
          </label>
          <Input
            id={dateId}
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
            }}
          />
        </div>
        <div className="grid gap-1">
          <label htmlFor={timeId} className="text-sm font-medium">
            Godzina
          </label>
          <NativeSelect
            id={timeId}
            value={chosen}
            disabled={starts === null || starts.length === 0}
            onChange={(event) => {
              setStart(event.target.value)
            }}
          >
            <option value="">
              {starts === null
                ? 'Wczytujemy…'
                : starts.length === 0
                  ? 'Brak wolnych godzin'
                  : 'Wybierz godzinę'}
            </option>
            {starts?.map((each) => (
              <option key={each} value={each}>
                {formatTime(each)}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      {starts?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {`Tego dnia nie ma wolnych godzin. Wybierz inny dzień, najpóźniej ${formatWeeks(BOOKING_HORIZON_WEEKS)} od dziś.`}
        </p>
      )}
      <label htmlFor={messageId} className="text-sm font-medium">
        Wiadomość (opcjonalnie)
      </label>
      <Textarea
        id={messageId}
        rows={2}
        value={message}
        onChange={(event) => {
          setMessage(event.target.value)
        }}
      />
      <FormError code={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={chosen === '' || pending}>
          Wyślij propozycję
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </form>
  )
}
