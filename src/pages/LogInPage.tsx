import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { dashboardPathFor, logInReturnKey, parseLogInReturn, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDomainAction } from '@/app/useDomainAction'
import { AuthShell } from '@/components/AuthShell'
import { FormError } from '@/components/FormError'
import { PasswordInput } from '@/components/PasswordInput'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DemoAccount } from '@/domain/accounts'
import type { Role, User } from '@/domain/tutors'

const groups: { role: Role; heading: string }[] = [
  { role: 'student', heading: 'Uczniowie' },
  { role: 'tutor', heading: 'Korepetytorzy' },
]

/**
 * Logging in with e-mail and password, plus the demo accounts: one click
 * logs in as a persona, so both sides of a booking are quick to see. Goes on
 * to the page that sent the visitor here, or else to their dashboard.
 */
export function LogInPage() {
  const session = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = parseLogInReturn(searchParams)
  const accounts = useDataSourceQuery((dataSource) => dataSource.listDemoAccounts(), [session.dataGeneration])
  const { error, pending, run } = useDomainAction()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function goOn(user: User) {
    await navigate(returnTo ?? dashboardPathFor(user))
  }

  async function submit() {
    const result: { user: User | null } = { user: null }
    const done = await run(async () => {
      result.user = await session.logIn({ email, password })
    })
    if (done && result.user !== null) await goOn(result.user)
  }

  const signUpLink =
    returnTo === null
      ? paths.signUp
      : `${paths.signUp}?${new URLSearchParams({ [logInReturnKey]: returnTo }).toString()}`
  const loaded = loadedOrNull(accounts) ?? []
  const demoPassword = loaded.find((each) => each.password !== null)?.password

  return (
    <AuthShell>
      <h1 className="text-[32px] leading-tight tracking-[-0.02em]">Zaloguj się</h1>
      <p className="mt-2 text-muted-foreground">
        Nie masz konta?{' '}
        <Link to={signUpLink} className="text-primary underline underline-offset-4">
          Załóż konto
        </Link>
      </p>

      <form
        className="mt-8 grid gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="grid gap-2">
          <label htmlFor="log-in-email" className="text-sm font-semibold">
            Adres e-mail
          </label>
          <Input
            id="log-in-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
            }}
          />
        </div>
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="log-in-password" className="text-sm font-semibold">
              Hasło
            </label>
            <Link to={paths.passwordReset} className="text-sm text-primary underline-offset-4 hover:underline">
              Nie pamiętasz hasła?
            </Link>
          </div>
          <PasswordInput
            id="log-in-password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
            }}
          />
        </div>
        <FormError code={error} />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          Zaloguj się
        </Button>
      </form>

      <div className="mt-10 border-t pt-8">
        <h2 className="text-xl">Konta demonstracyjne</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Kliknij, żeby od razu wejść na konto, albo wpisz jego e-mail powyżej
          {demoPassword !== undefined && (
            <>
              {' '}
              z hasłem <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground">{demoPassword}</code>
            </>
          )}
          .
        </p>
        {groups.map((group) => (
          <DemoGroup
            key={group.role}
            role={group.role}
            heading={group.heading}
            accounts={loaded.filter((each) => each.user.roles.includes(group.role))}
            currentUserId={session.user?.id ?? null}
            onPick={(account) => {
              void session.logInAs(account.user.id).then(goOn)
            }}
          />
        ))}
      </div>
    </AuthShell>
  )
}

function DemoGroup({
  role,
  heading,
  accounts,
  currentUserId,
  onPick,
}: {
  role: Role
  heading: string
  accounts: DemoAccount[]
  currentUserId: string | null
  onPick: (account: DemoAccount) => void
}) {
  return (
    <section aria-labelledby={`group-${role}`} className="mt-6">
      <h3 id={`group-${role}`} className="text-sm font-semibold text-muted-foreground">
        {heading}
      </h3>
      <ul className="mt-2 grid gap-1">
        {accounts.map((account) => {
          const current = currentUserId === account.user.id
          return (
            <li key={account.user.id}>
              <button
                type="button"
                aria-label={account.user.name}
                aria-current={current ? 'true' : undefined}
                onClick={() => {
                  onPick(account)
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=true]:bg-secondary"
              >
                <UserAvatar user={account.user} className="size-9" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-[15px] font-medium">{account.user.name}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{account.email}</span>
                </span>
                {current && <span className="text-xs text-muted-foreground">zalogowano</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
