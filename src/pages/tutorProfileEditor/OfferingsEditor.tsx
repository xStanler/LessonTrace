import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { formatHourlyRate, HOURLY_RATE_UNIT } from '@/app/format'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import type { Catalogue } from '@/domain/catalogue'
import type { DomainErrorCode } from '@/domain/errors'
import type { OfferingInput } from '@/domain/tutorProfileManagement'
import { LESSON_LENGTHS, type LessonLength, type Offering } from '@/domain/tutors'
import {
  checkboxClassName,
  fieldLabelClassName,
  formClassName,
  listItemClassName,
  parseNumber,
} from './editorKit'
import { EditorSection } from './EditorSection'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

/** The tutor's Offerings: Subject, Levels, hourly rate and allowed lengths. */
export function OfferingsEditor({
  offerings,
  onChanged,
}: {
  offerings: Offering[]
  onChanged: () => void
}) {
  const dataSource = useDataSource()
  const catalogue = loadedOrNull(useDataSourceQuery((ds) => ds.getCatalogue(), []))
  const action = useDomainAction()
  /** 'new', an Offering id being edited, or null. */
  const [editing, setEditing] = useState<string | null>(null)

  if (catalogue === null) return null
  const subjectName = (id: string) =>
    catalogue.subjects.find((subject) => subject.id === id)?.name ?? id
  const levelNames = (ids: string[]) =>
    catalogue.levels.filter((level) => ids.includes(level.id)).map((level) => level.name)

  async function save(offeringId: string | null, input: OfferingInput) {
    const done = await action.run(() =>
      offeringId === null
        ? dataSource.createOffering(input)
        : dataSource.updateOffering(offeringId, input),
    )
    if (done) {
      setEditing(null)
      onChanged()
    }
  }

  async function remove(offeringId: string) {
    if (await action.run(() => dataSource.deleteOffering(offeringId))) onChanged()
  }

  function startEditing(target: string) {
    action.clearError()
    setEditing(target)
  }

  const form = (initial: Offering | null) => (
    <OfferingForm
      catalogue={catalogue}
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
      title="Oferty"
      description="Co uczysz i za ile. Możesz mieć kilka ofert, np. inną stawkę dla liceum i dla studiów."
    >
      {offerings.length === 0 ? (
        editing === null && <p className="text-sm text-muted-foreground">Nie masz jeszcze żadnej oferty.</p>
      ) : (
        <ul aria-label="Twoje oferty" className="grid gap-3">
          {offerings.map((offering) =>
            editing === offering.id ? (
              <li key={offering.id}>{form(offering)}</li>
            ) : (
              <li key={offering.id} className={listItemClassName}>
                <div className="min-w-0">
                  <p className="font-medium">{subjectName(offering.subjectId)}</p>
                  <p className="text-sm text-muted-foreground">
                    {levelNames(offering.levelIds).join(', ')}
                  </p>
                  <p className="mt-1 text-sm">
                    {formatHourlyRate(offering.hourlyRate)} · lekcje {offering.lengths.join(', ')} min
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edytuj ofertę: ${subjectName(offering.subjectId)}`}
                    onClick={() => {
                      startEditing(offering.id)
                    }}
                  >
                    Edytuj
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={action.pending}
                    aria-label={`Usuń ofertę: ${subjectName(offering.subjectId)}`}
                    onClick={() => {
                      void remove(offering.id)
                    }}
                  >
                    Usuń
                  </Button>
                </div>
              </li>
            ),
          )}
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
              Dodaj ofertę
            </Button>
          </>
        )}
      </div>
    </EditorSection>
  )
}

function OfferingForm({
  catalogue,
  initial,
  pending,
  error,
  onSave,
  onCancel,
}: {
  catalogue: Catalogue
  initial: Offering | null
  pending: boolean
  error: DomainErrorCode | null
  onSave: (input: OfferingInput) => void
  onCancel: () => void
}) {
  const id = useId()
  const [subjectId, setSubjectId] = useState(initial?.subjectId ?? catalogue.subjects.at(0)?.id ?? '')
  const [levelIds, setLevelIds] = useState<string[]>(initial?.levelIds ?? [])
  const [rate, setRate] = useState(initial ? String(initial.hourlyRate) : '')
  const [lengths, setLengths] = useState<LessonLength[]>(initial?.lengths ?? [])

  function toggle<T>(list: T[], value: T, on: boolean): T[] {
    return on ? [...list, value] : list.filter((each) => each !== value)
  }

  return (
    <form
      className={formClassName}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ subjectId, levelIds, hourlyRate: parseNumber(rate), lengths })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <label htmlFor={`${id}-subject`} className={fieldLabelClassName}>
            Przedmiot
          </label>
          <NativeSelect
            id={`${id}-subject`}
            value={subjectId}
            onChange={(event) => {
              setSubjectId(event.target.value)
            }}
          >
            {catalogue.subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-rate`} className={fieldLabelClassName}>
            {`Stawka (${HOURLY_RATE_UNIT})`}
          </label>
          <Input
            id={`${id}-rate`}
            type="number"
            inputMode="decimal"
            min={1}
            value={rate}
            onChange={(event) => {
              setRate(event.target.value)
            }}
            className="h-10"
          />
        </div>
      </div>

      <fieldset>
        <legend className={fieldLabelClassName}>Poziomy</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {catalogue.levels.map((level) => (
            <label key={level.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className={checkboxClassName}
                checked={levelIds.includes(level.id)}
                onChange={(event) => {
                  setLevelIds(toggle(levelIds, level.id, event.target.checked))
                }}
              />
              {level.name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={fieldLabelClassName}>Długości lekcji</legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {LESSON_LENGTHS.map((length) => (
            <label key={length} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className={checkboxClassName}
                checked={lengths.includes(length)}
                onChange={(event) => {
                  setLengths(toggle(lengths, length, event.target.checked))
                }}
              />
              {length} min
            </label>
          ))}
        </div>
      </fieldset>

      <FormError code={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          Zapisz ofertę
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </form>
  )
}
