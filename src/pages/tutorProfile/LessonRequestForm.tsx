import { useId, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CheckCircle2 } from 'lucide-react'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import {
  formatDateTime,
  formatHourlyRate,
  formatLessonTime,
  formatPrice,
  formatSeriesRange,
  formatSeriesWeekly,
} from '@/app/format'
import { logInUrl, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDataSource } from '@/app/dataSourceContext'
import { StartPicker } from './StartPicker'
import { RecordingWarning } from '@/components/RecordingWarning'
import { Button, buttonVariants } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { isDomainError } from '@/domain/errors'
import type { TutorProfile, TutorProfileOffering } from '@/domain/profiles'
import { lessonPrice, type LessonRequestView } from '@/domain/requests'
import type { LessonLength } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { oneTimeLesson, seriesInputOf, type SeriesChoice } from './seriesChoice'
import { SeriesOptions } from './SeriesOptions'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

/**
 * The booking flow on a Tutor Profile: choose an Offering, Level, length and
 * start time, add an optional message, and send a one-time Lesson Request.
 * Visitors who pick a time are sent to log in first.
 */
export function LessonRequestForm({ profile }: { profile: TutorProfile }) {
  const { user } = useSession()
  const [sent, setSent] = useState<LessonRequestView | null>(null)

  if (user === undefined) return null
  if (profile.offerings.length === 0) {
    return <Note>Ten korepetytor nie ma jeszcze oferty.</Note>
  }
  if (profile.lessonRequestAccess === 'students-only') {
    return <Note>Prośby o lekcje mogą wysyłać tylko uczniowie.</Note>
  }
  if (sent !== null) {
    return (
      <Sent
        request={sent}
        onAnother={() => {
          setSent(null)
        }}
      />
    )
  }
  return (
    <BookingForm
      profile={profile}
      isVisitor={profile.lessonRequestAccess === 'log-in-first'}
      onSent={setSent}
    />
  )
}

function BookingForm({
  profile,
  isVisitor,
  onSent,
}: {
  profile: TutorProfile
  isVisitor: boolean
  onSent: (request: LessonRequestView) => void
}) {
  const dataSource = useDataSource()
  const navigate = useNavigate()
  const location = useLocation()
  const ids = { offering: useId(), level: useId(), message: useId() }

  const [offeringId, setOfferingId] = useState(profile.offerings[0].id)
  const [chosenLevelId, setChosenLevelId] = useState<string | null>(null)
  const [chosenLength, setChosenLength] = useState<LessonLength | null>(null)
  const [start, setStart] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [seriesChoice, setSeriesChoice] = useState<SeriesChoice>(oneTimeLesson)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The parent only renders this for a tutor with Offerings; each Offering
  // has at least one Level and one length.
  const offering: TutorProfileOffering =
    profile.offerings.find((each) => each.id === offeringId) ?? profile.offerings[0]
  const levelId =
    offering.levels.find((each) => each.id === chosenLevelId)?.id ?? offering.levels[0].id
  const length =
    chosenLength !== null && offering.lengths.includes(chosenLength)
      ? chosenLength
      : offering.lengths[0]

  function pickStart(picked: string) {
    if (isVisitor) {
      void navigate(logInUrl(location.pathname))
      return
    }
    setStart(picked)
    setError(null)
  }

  async function send(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()
    if (start === null) return
    setSending(true)
    setError(null)
    try {
      onSent(
        await dataSource.createLessonRequest({
          tutorId: profile.tutorId,
          offeringId: offering.id,
          levelId,
          length,
          start,
          message,
          series: seriesInputOf(seriesChoice),
        }),
      )
    } catch (caught) {
      if (!isDomainError(caught)) throw caught
      setError(domainErrorMessages[caught.code])
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void send(event)
      }}
      className="grid gap-5"
    >
      <div className="grid gap-4">
        <Field label="Oferta" htmlFor={ids.offering}>
          <NativeSelect
            id={ids.offering}
            value={offering.id}
            onChange={(event) => {
              setOfferingId(event.target.value)
              setStart(null)
            }}
          >
            {profile.offerings.map((each) => (
              <option key={each.id} value={each.id}>
                {`${each.subject.name} (${each.levels.map((level) => level.name).join(', ')}) · ${formatHourlyRate(each.hourlyRate)}`}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Poziom" htmlFor={ids.level}>
          <NativeSelect
            id={ids.level}
            value={levelId}
            onChange={(event) => {
              setChosenLevelId(event.target.value)
            }}
          >
            {offering.levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Długość lekcji</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-2">
          {offering.lengths.map((each) => (
            <label
              key={each}
              className={cn(
                'flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg border bg-card px-2 py-2 text-center text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                each === length
                  ? 'border-2 border-primary bg-secondary text-secondary-foreground'
                  : 'hover:bg-muted',
              )}
            >
              <input
                type="radio"
                name="length"
                value={each}
                checked={each === length}
                onChange={() => {
                  setChosenLength(each)
                  setStart(null)
                }}
                className="sr-only"
                aria-label={`${String(each)} min · ${formatPrice(lessonPrice(offering.hourlyRate, each))}`}
              />
              <span className="font-semibold">{`${String(each)} min`}</span>
              <span className="text-xs tabular-nums opacity-80">
                {formatPrice(lessonPrice(offering.hourlyRate, each))}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <SeriesOptions
        choice={seriesChoice}
        onChange={(choice) => {
          setSeriesChoice(choice)
          setError(null)
        }}
      />

      <StartPicker tutorId={profile.tutorId} length={length} start={start} onPick={pickStart} />

      {isVisitor ? (
        <p className="text-sm text-muted-foreground">
          Aby wysłać prośbę o lekcję,{' '}
          <Link
            to={logInUrl(location.pathname)}
            className="text-primary underline-offset-4 hover:underline"
          >
            zaloguj się jako uczeń
          </Link>
          .
        </p>
      ) : (
        <>
          <RecordingOutlook tutorId={profile.tutorId} />
          <div className="rounded-xl bg-muted px-4 py-3 text-sm">
            <p className="text-muted-foreground">
              {seriesChoice.weekly ? 'Pierwsza lekcja cyklu' : 'Wybrany termin'}
            </p>
            {start === null ? (
              <p>Wybierz godzinę rozpoczęcia powyżej.</p>
            ) : (
              <>
                <p className="font-medium">{formatLessonTime(start, length)}</p>
                {seriesChoice.weekly && <p>{formatSeriesWeekly(start, length)}</p>}
                <p className="mt-1 text-muted-foreground">
                  {`Cena: ${formatPrice(lessonPrice(offering.hourlyRate, length))}${seriesChoice.weekly ? ' za każdą lekcję' : ''}, płatna bezpośrednio korepetytorowi.`}
                </p>
              </>
            )}
          </div>
          <Field label="Wiadomość dla korepetytora (opcjonalnie)" htmlFor={ids.message}>
            <Textarea
              id={ids.message}
              value={message}
              maxLength={1000}
              placeholder="Np. z czym potrzebujesz pomocy"
              onChange={(event) => {
                setMessage(event.target.value)
              }}
            />
          </Field>
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={start === null || sending}>
            {seriesChoice.weekly ? 'Wyślij prośbę o cykl lekcji' : 'Wyślij prośbę o lekcję'}
          </Button>
        </>
      )}
    </form>
  )
}

/** The Recording Consent warning, when lessons with this tutor won't be recorded. */
function RecordingOutlook({ tutorId }: { tutorId: string }) {
  const recorded = loadedOrNull(
    useDataSourceQuery((ds) => ds.wouldLessonsBeRecorded(tutorId), [tutorId]),
  )
  return recorded === false ? <RecordingWarning /> : null
}

function Sent({ request, onAnother }: { request: LessonRequestView; onAnother: () => void }) {
  return (
    <div role="status">
      <p className="flex items-center gap-2 font-semibold">
        <CheckCircle2 className="size-5 text-success" aria-hidden />
        {request.series === undefined ? 'Prośba o lekcję wysłana' : 'Prośba o cykl lekcji wysłana'}
      </p>
      <p className="mt-2 text-sm">
        {`${request.subject.name} · ${request.level.name}, ${formatLessonTime(request.start, request.length)}`}
      </p>
      {request.series !== undefined && (
        <p className="text-sm">
          {`${formatSeriesWeekly(request.start, request.length)}. ${formatSeriesRange(request.series.firstDate, request.series.endDate)}.`}
        </p>
      )}
      <p className="mt-1 text-sm text-muted-foreground">
        {`${request.tutorName} może odpowiedzieć do ${formatDateTime(request.expiresAt)}. Potem prośba wygaśnie.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={paths.studentDashboard} className={buttonVariants()}>
          Przejdź do panelu ucznia
        </Link>
        <Button type="button" variant="outline" onClick={onAnother}>
          Wyślij kolejną prośbę
        </Button>
      </div>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm text-muted-foreground">{children}</p>
  )
}
