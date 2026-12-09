import { useState } from 'react'
import { ArrowLeft, Eye } from 'lucide-react'
import { UserAvatar } from '@/components/UserAvatar'
import type { OwnTutorProfile } from '@/domain/tutorProfileManagement'
import { Link } from 'react-router'
import { paths, tutorProfileUrl } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { useSession } from '@/app/session'
import type { User } from '@/domain/tutors'
import { AvailabilityEditor } from './tutorProfileEditor/AvailabilityEditor'
import { CertificatesEditor } from './tutorProfileEditor/CertificatesEditor'
import { OfferingsEditor } from './tutorProfileEditor/OfferingsEditor'
import { PhotoAndBioEditor } from './tutorProfileEditor/PhotoAndBioEditor'
import { ProfileChecklist } from './tutorProfileEditor/ProfileChecklist'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

const linkClassName =
  'inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline'

/**
 * The Tutor Dashboard's profile editor: photo, bio, Offerings, Certificates
 * and Availability, guided by the completeness checklist. New tutors land
 * here straight after sign-up.
 */
export function TutorProfileEditorPage() {
  return (
    <RequireRole role="tutor" title="Twój profil">
      {(user) => <TutorProfileEditor tutor={user} />}
    </RequireRole>
  )
}

function TutorProfileEditor({ tutor }: { tutor: User }) {
  const { refreshUser } = useSession()
  const [revision, setRevision] = useState(0)
  const state = loadedOrNull(
    useDataSourceQuery(
      async (ds) => {
        const [profile, completeness] = await Promise.all([
          ds.getOwnTutorProfile(),
          ds.getProfileCompleteness(),
        ])
        return { profile, completeness }
      },
      [tutor.id],
      revision,
    ),
  )
  const reload = () => {
    setRevision((each) => each + 1)
  }

  function changed() {
    reload()
    void refreshUser()
  }

  return (
    <>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
        <Link to={paths.tutorDashboard} className={linkClassName}>
          <ArrowLeft className="size-4" aria-hidden />
          Panel korepetytora
        </Link>
        <Link to={tutorProfileUrl(tutor.id)} className={linkClassName}>
          Zobacz swój profil publiczny
        </Link>
      </div>
      {state && (
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="grid min-w-0 gap-5">
            <PhotoAndBioEditor profile={state.profile} onChanged={changed} />
            <OfferingsEditor offerings={state.profile.offerings} onChanged={changed} />
            <AvailabilityEditor availability={state.profile.availability} onChanged={changed} />
            <CertificatesEditor certificates={state.profile.certificates} onChanged={changed} />
          </div>
          <aside className="grid gap-5 lg:sticky lg:top-6">
            <LivePreview profile={state.profile} />
            <ProfileChecklist completeness={state.completeness} />
          </aside>
        </div>
      )}
    </>
  )
}

/** The tutor's card as students see it in search, updated as the profile changes. */
function LivePreview({ profile }: { profile: OwnTutorProfile }) {
  const rates = profile.offerings.map((each) => each.hourlyRate)
  return (
    <section aria-labelledby="live-preview" className="rounded-[22px] border bg-muted p-3">
      <h2 id="live-preview" className="flex items-center gap-2 px-2 pt-1 pb-3 text-[15px] font-semibold">
        <Eye className="size-4 text-muted-foreground" aria-hidden />
        Podgląd na żywo
        <span className="ml-auto text-[13px] font-normal text-muted-foreground">tak widzą Cię uczniowie</span>
      </h2>
      <div className="rounded-2xl border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-3">
          <UserAvatar user={profile} className="size-14" />
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-semibold">{profile.name}</p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {rates.length === 0 ? 'Brak ofert' : `od ${String(Math.min(...rates))} zł / h`}
            </p>
          </div>
        </div>
        <p className="mt-4 line-clamp-4 border-t pt-4 text-sm leading-relaxed">
          {profile.bio.trim() === '' ? (
            <span className="text-muted-foreground">Tu pojawi się Twój opis.</span>
          ) : (
            profile.bio
          )}
        </p>
      </div>
    </section>
  )
}
