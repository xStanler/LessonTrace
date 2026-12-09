import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { useSession } from '@/app/session'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import type { ProfileItem } from '@/domain/profileCompleteness'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { AvailabilityEditor } from './tutorProfileEditor/AvailabilityEditor'
import { CertificatesEditor } from './tutorProfileEditor/CertificatesEditor'
import { OfferingsEditor } from './tutorProfileEditor/OfferingsEditor'
import { PhotoAndBioEditor } from './tutorProfileEditor/PhotoAndBioEditor'
import { ProfileChecklist } from './tutorProfileEditor/ProfileChecklist'

const steps = [
  { label: 'Zdjęcie i bio', needs: ['photo', 'bio'] },
  { label: 'Oferty', needs: ['offering'] },
  { label: 'Dostępność', needs: ['availability'] },
  { label: 'Certyfikaty', needs: [] },
] as const satisfies readonly { label: string; needs: readonly ProfileItem[] }[]

/**
 * The tutor's profile, one step at a time: the same editors as the profile
 * page, in the order a new tutor needs them to appear in search.
 */
export function TutorOnboardingPage() {
  return (
    <RequireRole role="tutor" title="Twój profil korepetytora">
      {(user) => <Onboarding tutor={user} />}
    </RequireRole>
  )
}

function Onboarding({ tutor }: { tutor: User }) {
  const { refreshUser } = useSession()
  const [revision, setRevision] = useState(0)
  const [step, setStep] = useState(0)
  const state = loadedOrNull(
    useDataSourceQuery(
      async (ds) => {
        const [profile, completeness] = await Promise.all([ds.getOwnTutorProfile(), ds.getProfileCompleteness()])
        return { profile, completeness }
      },
      [tutor.id],
      revision,
    ),
  )
  if (state === null) return <PageSkeleton />

  function changed() {
    setRevision((each) => each + 1)
    void refreshUser()
  }
  const done = (index: number) =>
    steps[index]?.needs.every((item: ProfileItem) => !state.completeness.missing.includes(item)) ?? false
  const current = steps[step] ?? steps[0]
  const isLast = step === steps.length - 1

  return (
    <div className="mt-2 grid gap-6">
      <ol aria-label="Kroki" className="grid grid-cols-4 gap-2">
        {steps.map((each, index) => (
          <li key={each.label}>
            <button
              type="button"
              aria-current={index === step ? 'step' : undefined}
              onClick={() => {
                setStep(index)
              }}
              className="grid w-full gap-2 text-left text-[13px]"
            >
              <span
                aria-hidden
                className={cn(
                  'h-1 rounded-full transition-colors duration-300',
                  index === step || done(index) ? 'bg-primary' : 'bg-muted',
                )}
              />
              <span
                className={cn(
                  'flex items-center gap-1',
                  index === step ? 'font-semibold text-primary' : done(index) ? 'font-medium' : 'text-muted-foreground',
                )}
              >
                {done(index) && index !== step && <Check className="size-3.5" aria-hidden />}
                {each.label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid gap-5">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {`Krok ${String(step + 1)} z ${String(steps.length)}: ${current.label} · zapisujemy na bieżąco`}
          </p>
          {step === 0 && <PhotoAndBioEditor profile={state.profile} onChanged={changed} />}
          {step === 1 && <OfferingsEditor offerings={state.profile.offerings} onChanged={changed} />}
          {step === 2 && <AvailabilityEditor availability={state.profile.availability} onChanged={changed} />}
          {step === 3 && <CertificatesEditor certificates={state.profile.certificates} onChanged={changed} />}
          <div className="flex justify-between gap-3 border-t pt-5">
            <Button
              variant="outline"
              size="lg"
              disabled={step === 0}
              onClick={() => {
                setStep(step - 1)
              }}
            >
              <ChevronLeft data-icon="inline-start" aria-hidden />
              Wstecz
            </Button>
            {isLast ? (
              <Link to={paths.tutorDashboard} className={buttonVariants({ size: 'lg' })}>
                Gotowe: przejdź do panelu
              </Link>
            ) : (
              <Button
                size="lg"
                onClick={() => {
                  setStep(step + 1)
                }}
              >
                {`Dalej: ${(steps[step + 1] ?? current).label.toLowerCase()}`}
                <ChevronRight data-icon="inline-end" aria-hidden />
              </Button>
            )}
          </div>
        </div>
        <aside className="lg:sticky lg:top-6">
          <ProfileChecklist completeness={state.completeness} />
        </aside>
      </div>
    </div>
  )
}
