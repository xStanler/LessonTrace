import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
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
        <div className="mt-6 grid gap-4">
          <ProfileChecklist completeness={state.completeness} />
          <PhotoAndBioEditor profile={state.profile} onChanged={changed} />
          <OfferingsEditor offerings={state.profile.offerings} onChanged={changed} />
          <AvailabilityEditor availability={state.profile.availability} onChanged={changed} />
          <CertificatesEditor certificates={state.profile.certificates} onChanged={changed} />
        </div>
      )}
    </>
  )
}
