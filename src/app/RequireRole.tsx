import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import type { Role, User } from '@/domain/tutors'
import { dashboardPathFor, paths } from './paths'
import { useSession } from './session'

const forRole: Record<Role, string> = {
  tutor: 'Ten panel jest dostępny tylko dla korepetytorów.',
  student: 'Ten panel jest dostępny tylko dla uczniów.',
}

/**
 * Shows `children` to a logged-in user with `role`, and otherwise explains
 * where to go instead. Only about which page to show: the DataSource still
 * checks every operation itself.
 */
export function RequireRole({
  role,
  title,
  children,
}: {
  role: Role
  /** The page's heading, shown in every case. */
  title: string
  children: (user: User) => ReactNode
}) {
  const { user } = useSession()
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {user?.roles.includes(role) ? (
        children(user)
      ) : (
        <div className="mt-6 rounded-xl border bg-card p-6 text-card-foreground">
          <p>{user === null ? 'Zaloguj się, aby zobaczyć ten panel.' : forRole[role]}</p>
          <Link
            to={user === null ? paths.logInAs : dashboardPathFor(user)}
            className={`${buttonVariants({ variant: 'default' })} mt-4`}
          >
            {user === null ? 'Wybierz użytkownika' : 'Przejdź do swojego panelu'}
          </Link>
        </div>
      )}
    </div>
  )
}
