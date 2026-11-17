import { RequireRole } from '@/app/RequireRole'
import { firstName } from '@/app/session'
import { StudentBookingSections } from './dashboard/BookingSections'

/** The Student Dashboard: upcoming lessons, Lesson Requests, Lesson Series, past lessons and Reviews. */
export function StudentDashboardPage() {
  return (
    <RequireRole role="student" title="Panel ucznia">
      {(user) => (
        <>
          <p className="mt-2 text-muted-foreground">Cześć, {firstName(user)}!</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <StudentBookingSections user={user} />
          </div>
        </>
      )}
    </RequireRole>
  )
}
