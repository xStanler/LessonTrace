import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { paths, tutorProfileUrl } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { firstName } from '@/app/session'
import { DashboardSection } from '@/components/DashboardSection'
import { buttonVariants } from '@/components/ui/button'
import { PendingLessonRequests } from './dashboard/PendingLessonRequests'
import type { ProfileCompleteness, ProfileItem } from '@/domain/profileCompleteness'
import type { User } from '@/domain/tutors'

const profileItemLabels: Record<ProfileItem, string> = {
  photo: 'zdjęcie',
  bio: 'opis',
  offering: 'co najmniej jedna oferta',
  availability: 'co najmniej jedno okno dostępności',
}

/** The Tutor Dashboard. Editors, answering requests and schedule arrive in later slices. */
export function TutorDashboardPage() {
  return (
    <RequireRole role="tutor" title="Panel korepetytora">
      {(user) => (
        <>
          <p className="mt-2 text-muted-foreground">Cześć, {firstName(user)}!</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <ProfileStatus tutor={user} />
            <DashboardSection title="Prośby o lekcje">
              <PendingLessonRequests
                user={user}
                side="tutor"
                empty="Nie masz jeszcze żadnych próśb o lekcje."
              />
            </DashboardSection>
            <DashboardSection title="Twój grafik">
              <p>Nie masz jeszcze zaplanowanych lekcji.</p>
            </DashboardSection>
          </div>
        </>
      )}
    </RequireRole>
  )
}

function ProfileStatus({ tutor }: { tutor: User }) {
  const dataSource = useDataSource()
  const [completeness, setCompleteness] = useState<ProfileCompleteness | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.getProfileCompleteness().then((loaded) => {
      if (current) setCompleteness(loaded)
    })
    return () => {
      current = false
    }
  }, [dataSource, tutor.id])

  return (
    <DashboardSection title="Twój profil">
      {completeness?.missing.length === 0 && (
        <>
          <p>Profil jest kompletny i widać go w wyszukiwarce.</p>
          <Link
            to={tutorProfileUrl(tutor.id)}
            className="mt-2 inline-block text-primary underline-offset-4 hover:underline"
          >
            Zobacz swój profil
          </Link>
        </>
      )}
      {completeness && completeness.missing.length > 0 && (
        <>
          <p>Uzupełnij profil, aby pojawić się w wyszukiwarce. Brakuje:</p>
          <ul className="mt-1 list-disc pl-5">
            {completeness.missing.map((item) => (
              <li key={item}>{profileItemLabels[item]}</li>
            ))}
          </ul>
        </>
      )}
      {completeness && (
        <Link
          to={paths.tutorProfileEditor}
          className={`${buttonVariants({ variant: completeness.missing.length === 0 ? 'outline' : 'default', size: 'sm' })} mt-3`}
        >
          {completeness.missing.length === 0 ? 'Edytuj profil' : 'Uzupełnij profil'}
        </Link>
      )}
    </DashboardSection>
  )
}
