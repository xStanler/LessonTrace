import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { dashboardPathFor, logInReturnKey, parseLogInReturn, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { UserAvatar } from '@/components/UserAvatar'
import type { Role, User } from '@/domain/tutors'

const groups: { role: Role; heading: string }[] = [
  { role: 'student', heading: 'Uczniowie' },
  { role: 'tutor', heading: 'Korepetytorzy' },
]

/**
 * The fake "log in as…" picker: choose any seeded Tutor or Student. Goes on
 * to the page that sent the visitor here, or else to their dashboard.
 */
export function LogInAsPage() {
  const dataSource = useDataSource()
  const session = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = parseLogInReturn(searchParams)
  const [users, setUsers] = useState<User[] | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.listDemoUsers().then((loaded) => {
      if (current) setUsers(loaded)
    })
    return () => {
      current = false
    }
  }, [dataSource])

  async function logInAs(userId: string) {
    const user = await session.logInAs(userId)
    await navigate(returnTo ?? dashboardPathFor(user))
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Zaloguj się jako…</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        To wersja demonstracyjna, więc nie ma haseł. Wybierz ucznia lub
        korepetytora i przełączaj się między nimi, żeby zobaczyć obie strony
        rezerwacji.
      </p>
      <p className="mt-2 text-sm">
        Nie masz konta?{' '}
        <Link
          to={
            returnTo === null
              ? paths.signUp
              : `${paths.signUp}?${new URLSearchParams({ [logInReturnKey]: returnTo }).toString()}`
          }
          className="text-primary underline-offset-4 hover:underline">
          Załóż konto
        </Link>
      </p>

      {groups.map((group) => {
        const members = users?.filter((user) => user.roles.includes(group.role)) ?? []
        return (
          <section key={group.role} aria-labelledby={`group-${group.role}`} className="mt-8">
            <h2 id={`group-${group.role}`} className="text-lg font-semibold">
              {group.heading}
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((user) => {
                const current = session.user?.id === user.id
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      aria-current={current ? 'true' : undefined}
                      onClick={() => {
                        void logInAs(user.id)
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left text-card-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <UserAvatar user={user} />
                      <span className="min-w-0 flex-1 truncate font-medium">{user.name}</span>
                      {current && (
                        <span aria-hidden className="text-xs text-muted-foreground">
                          zalogowano
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
