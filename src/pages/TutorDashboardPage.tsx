import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { paths, tutorProfileUrl } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { DashboardSection } from '@/components/DashboardSection'
import { buttonVariants } from '@/components/ui/button'
import { TutorBookingSections } from './dashboard/BookingSections'
import type { ProfileCompleteness, ProfileItem } from '@/domain/profileCompleteness'
import type { User } from '@/domain/tutors'

const profileItemLabels: Record<ProfileItem, string> = {
  photo: 'zdjęcie',
  bio: 'opis',
  offering: 'co najmniej jedna oferta',
  availability: 'co najmniej jedno okno dostępności',
}

/** The Tutor Dashboard: profile status, Lesson Requests to answer, schedule and past lessons. */
export function TutorDashboardPage() {
  return (
    <RequireRole role="tutor" title="Panel korepetytora">
      {(user) => (
        <TutorBookingSections user={user} aside={<ProfileStatus tutor={user} />} />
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
      <div className="rounded-2xl border bg-card p-5 text-card-foreground">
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
          <ul className="mt-2 grid list-disc gap-1 pl-5">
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
      </div>
    </DashboardSection>
  )
}
