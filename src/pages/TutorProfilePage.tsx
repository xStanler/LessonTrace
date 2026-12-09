import { useId, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarX, ChevronRight, Clock, UserX } from 'lucide-react'
import { formatDate, formatDays, formatHourlyRate, formatRatingSummary } from '@/app/format'
import { FREE_CANCELLATION_DAYS } from '@/domain/policy'
import { paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { Stars } from '@/components/Stars'
import { buttonVariants } from '@/components/ui/button'
import type { TutorProfile, TutorProfileOffering } from '@/domain/profiles'
import { AvailabilityCalendar } from './tutorProfile/AvailabilityCalendar'
import { CertificateItem } from './tutorProfile/CertificateItem'
import { LessonRequestForm } from './tutorProfile/LessonRequestForm'
import { ReviewForm } from './tutorProfile/ReviewForm'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { FadeIn, TutorProfileSkeleton } from '@/components/Skeleton'
import { cn } from '@/lib/utils'

export function TutorProfilePage() {
  const { tutorId = '' } = useParams()
  const [revision, setRevision] = useState(0)
  const { user } = useSession()
  // The profile says what the session user may do, so it is read per user.
  const profile = useDataSourceQuery(
    (ds) => ds.getTutorProfile(tutorId),
    [tutorId, user?.id],
    revision,
  )

  return (
    <div className="mx-auto max-w-304 px-4 py-6 sm:px-8 sm:py-8">
      <nav aria-label="Okruszki">
        <ol className="flex flex-wrap items-center gap-2 text-sm">
          <li>
            <Link
              to={paths.findTutor}
              className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Wróć do wyszukiwania
            </Link>
          </li>
          {profile.status === 'loaded' && (
            <>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              <li aria-current="page">{profile.value.name}</li>
            </>
          )}
        </ol>
      </nav>
      {profile.status === 'loading' ? (
        <TutorProfileSkeleton />
      ) : profile.status === 'refused' ? (
        <NotFound />
      ) : (
        <FadeIn key={tutorId}>
          <Profile
            profile={profile.value}
            onReviewSaved={() => {
              setRevision((current) => current + 1)
            }}
          />
        </FadeIn>
      )}
    </div>
  )
}

function Profile({
  profile,
  onReviewSaved,
}: {
  profile: TutorProfile
  onReviewSaved: () => void
}) {
  const { user } = useSession()
  const subjects = [...new Set(profile.offerings.map((offering) => offering.subject.name))].join(' · ')
  return (
    <article className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="grid min-w-0 content-start gap-8">
        <header className="rounded-2xl border bg-card p-6 text-card-foreground sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
            {profile.photoUrl !== null && (
              <img
                src={profile.photoUrl}
                alt={`Zdjęcie: ${profile.name}`}
                className="size-24 shrink-0 rounded-full object-cover sm:size-28"
              />
            )}
            <div className="grid min-w-0 gap-2">
              <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[40px]">{profile.name}</h1>
              {subjects && <p className="text-muted-foreground">{subjects}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="flex items-center gap-2">
                  {profile.rating !== null && <Stars stars={profile.rating} />}
                  <span className="font-semibold">
                    {formatRatingSummary(profile.rating, profile.reviews.length)}
                  </span>
                </span>
                <span
                  className="flex items-center gap-1.5 text-muted-foreground"
                  title={`Lekcje odwołane przez korepetytora mniej niż ${formatDays(FREE_CANCELLATION_DAYS)} przed terminem.`}
                >
                  <CalendarX className="size-4" aria-hidden />
                  {`Późne odwołania: ${String(profile.lateCancellationCount)}`}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {`Lekcje odwołane przez korepetytora mniej niż ${formatDays(FREE_CANCELLATION_DAYS)} przed terminem.`}
              </p>
            </div>
          </div>
          <Section title="O mnie" className="mt-6">
            <p className="leading-relaxed whitespace-pre-line">{profile.bio}</p>
          </Section>
        </header>

        <Section title="Oferta">
          <ul className="grid gap-4 sm:grid-cols-2">
            {profile.offerings.map((offering) => (
              <OfferingItem key={offering.id} offering={offering} />
            ))}
          </ul>
        </Section>

        <Section title="Dostępność" card>
          <AvailabilityCalendar tutorId={profile.tutorId} />
        </Section>

        <Section title="Certyfikaty">
          {profile.certificates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Brak certyfikatów.</p>
          ) : (
            <ul className="rounded-2xl border bg-card">
              {profile.certificates.map((certificate) => (
                <CertificateItem key={certificate.id} certificate={certificate} />
              ))}
            </ul>
          )}
        </Section>

        <Section title="Opinie" aside="Tylko od uczniów po odbytej lekcji">
          {profile.reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ten korepetytor nie ma jeszcze opinii.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {profile.reviews.map((review) => (
                <li
                  key={review.id}
                  aria-label={`Opinia: ${review.authorName}`}
                  className="grid content-start gap-2 rounded-2xl border bg-card p-5 text-card-foreground"
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft font-heading text-sm font-semibold text-success"
                    >
                      {initials(review.authorName)}
                    </span>
                    <div>
                      <p className="font-semibold">{review.authorName}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(review.updatedAt)}</p>
                    </div>
                  </div>
                  <Stars stars={review.stars} className="[&_svg]:size-3.5" />
                  {review.text !== null && <p className="text-[15px]">{review.text}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        {user?.roles.includes('student') === true && (
          <Section title="Twoja opinia" card>
            <ReviewForm tutorId={profile.tutorId} student={user} onSaved={onReviewSaved} />
          </Section>
        )}
      </div>

      <aside className="rounded-2xl border bg-card p-6 text-card-foreground shadow-card lg:sticky lg:top-6">
        <Section title="Zarezerwuj lekcję">
          <LessonRequestForm profile={profile} />
        </Section>
      </aside>
    </article>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function Section({
  title,
  aside,
  card,
  className,
  children,
}: {
  title: string
  aside?: string
  /** Draws the section as one card, title inside. */
  card?: boolean
  className?: string
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className={cn(card && 'rounded-2xl border bg-card p-6 text-card-foreground', className)}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-2xl">
          {title}
        </h2>
        {aside && <p className="text-sm text-muted-foreground">{aside}</p>}
      </div>
      {children}
    </section>
  )
}

function OfferingItem({ offering }: { offering: TutorProfileOffering }) {
  return (
    <li className="grid content-start gap-3 rounded-2xl border bg-card p-5 text-card-foreground">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-heading text-lg font-semibold">{offering.subject.name}</p>
        <p className="shrink-0 font-heading text-xl font-semibold tabular-nums">
          {formatHourlyRate(offering.hourlyRate)}
        </p>
      </div>
      <ul aria-label="Poziomy" className="flex flex-wrap gap-1.5">
        {offering.levels.map((level) => (
          <li key={level.id} className="rounded-md bg-muted px-2 py-0.5 text-[13px]">
            {level.name}
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
        <Clock className="size-4" aria-hidden />
        {offering.lengths.map((length) => `${String(length)} min`).join(' · ')}
      </p>
    </li>
  )
}

function NotFound() {
  return (
    <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <UserX className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl">Nie znaleźliśmy tego korepetytora</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Ten profil nie istnieje albo został usunięty.
      </p>
      <Link to={paths.findTutor} className={buttonVariants({ variant: 'outline', className: 'mt-6' })}>
        Szukaj korepetytorów
      </Link>
    </div>
  )
}
