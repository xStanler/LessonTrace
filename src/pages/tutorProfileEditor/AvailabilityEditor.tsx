import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import type { DomainErrorCode } from '@/domain/errors'
import type { AvailabilityWindowInput } from '@/domain/tutorProfileManagement'
import type { AvailabilityWindow, Weekday } from '@/domain/tutors'
import { fieldLabelClassName, formClassName, listItemClassName } from './editorKit'
import { EditorSection } from './EditorSection'

const weekdayNames: Record<Weekday, string> = {
  1: 'Poniedziałek',
  2: 'Wtorek',
  3: 'Środa',
  4: 'Czwartek',
  5: 'Piątek',
  6: 'Sobota',
  7: 'Niedziela',
}
const weekdays = [1, 2, 3, 4, 5, 6, 7] as const

/** The tutor's recurring weekly Availability windows. */
export function AvailabilityEditor({
  availability,
  onChanged,
}: {
  availability: AvailabilityWindow[]
  onChanged: () => void
}) {
  const dataSource = useDataSource()
  const action = useDomainAction()
  const [editing, setEditing] = useState<string | null>(null)

  async function save(windowId: string | null, input: AvailabilityWindowInput) {
    const done = await action.run(() =>
      windowId === null
        ? dataSource.createAvailabilityWindow(input)
        : dataSource.updateAvailabilityWindow(windowId, input),
    )
    if (done) {
      setEditing(null)
      onChanged()
    }
  }

  async function remove(windowId: string) {
    if (await action.run(() => dataSource.deleteAvailabilityWindow(windowId))) onChanged()
  }

  function startEditing(target: string) {
    action.clearError()
    setEditing(target)
  }

  const form = (initial: AvailabilityWindow | null) => (
    <AvailabilityWindowForm
      initial={initial}
      pending={action.pending}
      error={action.error}
      onSave={(input) => {
        void save(initial?.id ?? null, input)
      }}
      onCancel={() => {
        setEditing(null)
      }}
    />
  )

  return (
    <EditorSection
      title="Dostępność"
      description="Stałe okna w tygodniu (czas polski), w których uczniowie mogą prosić o lekcje."
    >
      {availability.length === 0 ? (
        editing === null && (
          <p className="text-sm text-muted-foreground">Nie dodano jeszcze okien dostępności.</p>
        )
      ) : (
        <ul aria-label="Twoje okna dostępności" className="grid gap-3">
          {availability.map((window) => {
            const label = `${weekdayNames[window.weekday]} ${window.start}–${window.end}`
            return editing === window.id ? (
              <li key={window.id}>{form(window)}</li>
            ) : (
              <li key={window.id} className={listItemClassName}>
                <p className="flex flex-wrap gap-x-3">
                  <span className="font-medium">{weekdayNames[window.weekday]}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {window.start}–{window.end}
                  </span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edytuj okno: ${label}`}
                    onClick={() => {
                      startEditing(window.id)
                    }}
                  >
                    Edytuj
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={action.pending}
                    aria-label={`Usuń okno: ${label}`}
                    onClick={() => {
                      void remove(window.id)
                    }}
                  >
                    Usuń
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-3">
        {editing === 'new' ? (
          form(null)
        ) : (
          <>
            {editing === null && <FormError code={action.error} />}
            <Button
              variant="outline"
              className="mt-1"
              onClick={() => {
                startEditing('new')
              }}
            >
              Dodaj okno dostępności
            </Button>
          </>
        )}
      </div>
    </EditorSection>
  )
}

function AvailabilityWindowForm({
  initial,
  pending,
  error,
  onSave,
  onCancel,
}: {
  initial: AvailabilityWindow | null
  pending: boolean
  error: DomainErrorCode | null
  onSave: (input: AvailabilityWindowInput) => void
  onCancel: () => void
}) {
  const id = useId()
  const [weekday, setWeekday] = useState<Weekday>(initial?.weekday ?? 1)
  const [start, setStart] = useState(initial?.start ?? '')
  const [end, setEnd] = useState(initial?.end ?? '')

  return (
    <form
      className={formClassName}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ weekday, start, end })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <label htmlFor={`${id}-weekday`} className={fieldLabelClassName}>
            Dzień tygodnia
          </label>
          <NativeSelect
            id={`${id}-weekday`}
            value={weekday}
            onChange={(event) => {
              setWeekday(Number(event.target.value) as Weekday)
            }}
          >
            {weekdays.map((each) => (
              <option key={each} value={each}>
                {weekdayNames[each]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-start`} className={fieldLabelClassName}>
            Od
          </label>
          <Input
            id={`${id}-start`}
            type="time"
            step={900}
            value={start}
            onChange={(event) => {
              setStart(event.target.value)
            }}
            className="h-10"
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-end`} className={fieldLabelClassName}>
            Do
          </label>
          <Input
            id={`${id}-end`}
            type="time"
            step={900}
            value={end}
            onChange={(event) => {
              setEnd(event.target.value)
            }}
            className="h-10"
          />
        </div>
      </div>
      <FormError code={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          Zapisz okno
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </form>
  )
}
