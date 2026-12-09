import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { parseLogInReturn, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { RecordingConsentField } from '@/components/RecordingConsentField'
import { AuthShell } from '@/components/AuthShell'
import { PasswordInput } from '@/components/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PASSWORD_MIN_LENGTH } from '@/domain/accounts'
import type { Role } from '@/domain/tutors'
import { cn } from '@/lib/utils'

const roleChoices: { role: Role; label: string; description: string }[] = [
  {
    role: 'student',
    label: 'Uczeń',
    description: 'Chcę znaleźć korepetytora i umawiać lekcje.',
  },
  {
    role: 'tutor',
    label: 'Korepetytor',
    description: 'Chcę uczyć: założę profil, dodam ofertę i dostępność.',
  },
]

/** Sign-up: name, e-mail, password, role and Recording Consent. */
export function SignUpPage() {
  const session = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = parseLogInReturn(searchParams)
  const { error, pending, run } = useDomainAction()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('student')
  const [recordingConsent, setRecordingConsent] = useState(false)

  async function submit() {
    const done = await run(() => session.signUp({ name, email, password, role, recordingConsent }))
    // A new tutor continues straight into filling in the profile; a student
    // goes back to the page that asked them to log in, if any.
    if (done) {
      await navigate(
        role === 'tutor' ? paths.tutorProfileEditor : (returnTo ?? paths.studentDashboard),
      )
    }
  }

  return (
    <AuthShell>
      <h1 className="text-[32px] leading-tight tracking-[-0.02em]">Załóż konto</h1>
      <p className="mt-2 text-muted-foreground">
        To wersja demonstracyjna: konto zapisuje się tylko w tej przeglądarce.
        Samego hasła nie przechowujemy, tylko jego skrót.
      </p>

      <form
        className="mt-8 grid gap-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="grid gap-2">
          <label htmlFor="sign-up-name" className="text-sm font-semibold">
            Imię i nazwisko
          </label>
          <Input
            id="sign-up-name"
            autoComplete="name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
          />
        </div>

        <div className="grid gap-2">
          <label htmlFor="sign-up-email" className="text-sm font-semibold">
            Adres e-mail
          </label>
          <Input
            id="sign-up-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
            }}
          />
        </div>

        <div className="grid gap-2">
          <label htmlFor="sign-up-password" className="text-sm font-semibold">
            Hasło
          </label>
          <PasswordInput
            id="sign-up-password"
            autoComplete="new-password"
            aria-describedby="sign-up-password-hint"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
            }}
          />
          <p id="sign-up-password-hint" className="text-[13px] text-muted-foreground">
            Co najmniej {PASSWORD_MIN_LENGTH} znaków.
          </p>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Kim jesteś?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {roleChoices.map((choice) => (
              <label
                key={choice.role}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-xl border bg-card p-4 text-card-foreground transition-colors hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                  role === choice.role && 'border-2 border-primary bg-secondary hover:bg-secondary',
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={choice.role}
                  checked={role === choice.role}
                  onChange={() => {
                    setRole(choice.role)
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="block font-medium">{choice.label}</span>
                  <span className="block text-sm text-muted-foreground">
                    {choice.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rounded-xl bg-ai-soft p-4">
          <RecordingConsentField checked={recordingConsent} onChange={setRecordingConsent} />
        </div>

        <FormError code={error} />

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            Załóż konto
          </Button>
          <Link
            to={paths.logIn}
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Masz już konto? Zaloguj się
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}
