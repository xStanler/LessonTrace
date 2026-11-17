import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { firstName } from '@/app/session'
import { DashboardSection } from '@/components/DashboardSection'

/** The Student Dashboard. Its schedule and requests arrive in later slices. */
export function StudentDashboardPage() {
  return (
    <RequireRole role="student" title="Panel ucznia">
      {(user) => (
        <>
          <p className="mt-2 text-muted-foreground">Cześć, {firstName(user)}!</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <DashboardSection title="Nadchodzące lekcje">
              <p>Nie masz jeszcze zaplanowanych lekcji.</p>
              <Link
                to={paths.findTutor}
                className="mt-2 inline-block text-primary underline-offset-4 hover:underline"
              >
                Znajdź korepetytora
              </Link>
            </DashboardSection>
            <DashboardSection title="Oczekujące prośby o lekcje">
              <p>Nie masz oczekujących próśb o lekcje.</p>
            </DashboardSection>
            <DashboardSection title="Minione lekcje">
              <p>Tu pojawią się Twoje minione lekcje z notatkami i quizami.</p>
            </DashboardSection>
          </div>
        </>
      )}
    </RequireRole>
  )
}
