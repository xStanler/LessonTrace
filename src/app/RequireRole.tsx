import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import type { Role, User } from '@/domain/tutors'
import { dashboardPathFor, paths } from './paths'
import { useSession } from './session'
import { formatToday } from './format'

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
  const [today] = useState(() => new Date())
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-304 px-4 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 grid gap-1">
        <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[40px]">{title}</h1>
        {user?.roles.includes(role) && (
          <p className="text-muted-foreground first-letter:uppercase">
            {`${formatToday(today)} · ${user.name}`}
          </p>
        )}
      </div>
      {user?.roles.includes(role) ? (
        children(user)
      ) : (
        <div className="max-w-xl rounded-2xl border bg-card p-6 text-card-foreground">
          <p>{user === null ? 'Zaloguj się, aby zobaczyć ten panel.' : forRole[role]}</p>
          <Link
            to={user === null ? paths.logIn : dashboardPathFor(user)}
            className={`${buttonVariants({ variant: 'default' })} mt-4`}
          >
            {user === null ? 'Zaloguj się' : 'Przejdź do swojego panelu'}
          </Link>
        </div>
      )}
    </div>
  )
}
