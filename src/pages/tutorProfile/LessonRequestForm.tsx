import { useId, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import {
  formatDateRange,
  formatDateTime,
  formatDay,
  formatDays,
  formatHourlyRate,
  formatLessonTime,
  formatPrice,
  formatSeriesRange,
  formatSeriesWeekly,
  formatTime,
  formatWeeks,
} from '@/app/format'
import { logInUrl, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDataSource } from '@/app/dataSourceContext'
import { RecordingWarning } from '@/components/RecordingWarning'
import { Button, buttonVariants } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { isDomainError } from '@/domain/errors'
import { BOOKING_HORIZON_WEEKS, MINIMUM_NOTICE_DAYS } from '@/domain/policy'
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
      className="grid gap-5 rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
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
        <legend className="mb-2 text-sm font-medium">Długość lekcji</legend>
        <div className="flex flex-wrap gap-2">
          {offering.lengths.map((each) => (
            <label
              key={each}
              className={cn(
                'flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                each === length ? 'border-primary bg-primary/10' : 'hover:bg-muted',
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
                className="accent-primary"
              />
              {`${String(each)} min · ${formatPrice(lessonPrice(offering.hourlyRate, each))}`}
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
          <div className="rounded-lg bg-muted px-3 py-2 text-sm">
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
          <Button type="submit" className="h-10 sm:justify-self-start" disabled={start === null || sending}>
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

/** Start times for the chosen length, a week at a time. */
function StartPicker({
  tutorId,
  length,
  start,
  onPick,
}: {
  tutorId: string
  length: LessonLength
  start: string | null
  onPick: (start: string) => void
}) {
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined)
  const week = useDataSourceQuery(
    (ds) => ds.getRequestableStarts({ tutorId, length, weekStart }),
    [tutorId, length, weekStart],
  )
  const loaded = week.status === 'loaded' ? week.value : null
  const firstDay = loaded?.days[0]
  const lastDay = loaded?.days[6]
  const days = loaded?.days.filter((day) => day.starts.length > 0) ?? []

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Termin</legend>
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Poprzedni tydzień"
          disabled={loaded?.previousWeekStart == null}
          onClick={() => {
            if (loaded?.previousWeekStart) setWeekStart(loaded.previousWeekStart)
          }}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p className="text-center text-sm font-medium" aria-live="polite">
          {firstDay && lastDay ? formatDateRange(firstDay.date, lastDay.date) : 'Wczytujemy…'}
        </p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Następny tydzień"
          disabled={loaded?.nextWeekStart == null}
          onClick={() => {
            if (loaded?.nextWeekStart) setWeekStart(loaded.nextWeekStart)
          }}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      {loaded !== null && days.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          W tym tygodniu nie ma wolnych terminów. Sprawdź następny tydzień.
        </p>
      )}
      <div className="mt-3 grid gap-3">
        {days.map((day) => {
          const label = formatDay(day.date)
          return (
            <div key={day.date} role="group" aria-label={label}>
              <p className="mb-1.5 text-sm first-letter:uppercase">{label}</p>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-8">
                {day.starts.map((each) => (
                  <Button
                    key={each}
                    type="button"
                    variant={each === start ? 'default' : 'outline'}
                    aria-pressed={each === start}
                    className="h-10 tabular-nums"
                    onClick={() => {
                      onPick(each)
                    }}
                  >
                    {formatTime(each)}
                  </Button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {`Godziny w czasie polskim. Prośbę wyślesz najwcześniej ${formatDays(MINIMUM_NOTICE_DAYS)} i najpóźniej ${formatWeeks(BOOKING_HORIZON_WEEKS)} przed lekcją. Terminy, o które proszą już inni uczniowie, wciąż możesz wybrać.`}
      </p>
    </fieldset>
  )
}

function Sent({ request, onAnother }: { request: LessonRequestView; onAnother: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5" role="status">
      <p className="flex items-center gap-2 font-semibold">
        <CheckCircle2 className="size-5 text-primary" aria-hidden />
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
        <Link to={paths.studentDashboard} className={buttonVariants({ className: 'h-10' })}>
          Przejdź do panelu ucznia
        </Link>
        <Button type="button" variant="outline" className="h-10" onClick={onAnother}>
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
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">{children}</p>
  )
}
