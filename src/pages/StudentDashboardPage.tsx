import { RequireRole } from '@/app/RequireRole'
import { StudentBookingSections } from './dashboard/BookingSections'

/** The Student Dashboard: upcoming lessons, Lesson Requests, Lesson Series, past lessons and Reviews. */
export function StudentDashboardPage() {
  return (
    <RequireRole role="student" title="Panel ucznia">
      {(user) => <StudentBookingSections user={user} />}
    </RequireRole>
  )
}
