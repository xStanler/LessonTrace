import { useId, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, UserX } from 'lucide-react'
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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Link
        to={paths.findTutor}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Wróć do wyszukiwania
      </Link>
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
  return (
    <article className="mt-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        {profile.photoUrl !== null && (
          <img
            src={profile.photoUrl}
            alt={`Zdjęcie: ${profile.name}`}
            className="size-24 shrink-0 rounded-full object-cover sm:size-28"
          />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{profile.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {profile.rating !== null && <Stars stars={profile.rating} />}
            <span className="font-medium">
              {formatRatingSummary(profile.rating, profile.reviews.length)}
            </span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            <p>{`Późne odwołania: ${String(profile.lateCancellationCount)}`}</p>
            <p className="text-xs">
              {`Lekcje odwołane przez korepetytora mniej niż ${formatDays(FREE_CANCELLATION_DAYS)} przed terminem.`}
            </p>
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 content-start gap-8">
          <Section title="O mnie">
            <p className="leading-relaxed whitespace-pre-line">{profile.bio}</p>
          </Section>

          <Section title="Dostępność">
            <AvailabilityCalendar tutorId={profile.tutorId} />
          </Section>

          <Section title="Zarezerwuj lekcję">
            <LessonRequestForm profile={profile} />
          </Section>

          {user?.roles.includes('student') === true && (
            <Section title="Twoja opinia">
              <ReviewForm tutorId={profile.tutorId} student={user} onSaved={onReviewSaved} />
            </Section>
          )}

          <Section title="Opinie">
            {profile.reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ten korepetytor nie ma jeszcze opinii.
              </p>
            ) : (
              <ul className="grid gap-3">
                {profile.reviews.map((review) => (
                  <li
                    key={review.id}
                    aria-label={`Opinia: ${review.authorName}`}
                    className="rounded-lg border bg-card p-4 text-card-foreground"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{review.authorName}</p>
                      <Stars stars={review.stars} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(review.updatedAt)}
                    </p>
                    {review.text !== null && <p className="mt-2 text-sm">{review.text}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="grid min-w-0 content-start gap-8">
          <Section title="Oferta">
            <ul className="grid gap-3">
              {profile.offerings.map((offering) => (
                <OfferingItem key={offering.id} offering={offering} />
              ))}
            </ul>
          </Section>

          <Section title="Certyfikaty">
            {profile.certificates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Brak certyfikatów.</p>
            ) : (
              <ul className="grid gap-3">
                {profile.certificates.map((certificate) => (
                  <CertificateItem key={certificate.id} certificate={certificate} />
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </article>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function OfferingItem({ offering }: { offering: TutorProfileOffering }) {
  return (
    <li className="rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">{offering.subject.name}</p>
        <p className="shrink-0 font-medium text-primary">
          {formatHourlyRate(offering.hourlyRate)}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {offering.levels.map((level) => level.name).join(', ')}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        {offering.lengths.map((length) => `${String(length)} min`).join(' · ')}
      </p>
    </li>
  )
}

function NotFound() {
  return (
    <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center">
      <UserX className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="mt-4 text-lg font-semibold">Nie znaleźliśmy tego korepetytora</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Ten profil nie istnieje albo został usunięty.
      </p>
      <Link to={paths.findTutor} className={buttonVariants({ variant: 'outline', className: 'mt-6 h-9' })}>
        Szukaj korepetytorów
      </Link>
    </div>
  )
}
