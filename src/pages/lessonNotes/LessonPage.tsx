import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { formatLessonTime } from '@/app/format'
import { dashboardPathFor, logInUrl } from '@/app/paths'
import { useSession } from '@/app/session'
import { buttonVariants } from '@/components/ui/button'
import type { DomainErrorCode } from '@/domain/errors'
import type { LessonView } from '@/domain/lessons'
import type { User } from '@/domain/tutors'

/**
 * The frame of a page about one lesson (Lesson Notes, Quiz, Quiz Result):
 * its heading, and a way to log in for visitors. The DataSource decides who
 * may see the lesson.
 */
export function LessonPage({
  title,
  children,
}: {
  title: string
  children: (user: User) => ReactNode
}) {
  const { user } = useSession()
  const location = useLocation()
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {user === null ? (
        <Card>
          <p>Zaloguj się, aby zobaczyć tę stronę.</p>
          <Link
            to={logInUrl(location.pathname)}
            className={`${buttonVariants({ variant: 'default' })} mt-4`}
          >
            Wybierz użytkownika
          </Link>
        </Card>
      ) : (
        children(user)
      )}
    </div>
  )
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 rounded-xl border bg-card p-5 text-card-foreground sm:p-6">{children}</div>
  )
}

/** Which lesson the page is about: Subject, Level, time and the other side. */
export function LessonHeader({ lesson, user }: { lesson: LessonView; user: User }) {
  const other =
    user.id === lesson.studentId
      ? `Korepetytor: ${lesson.tutorName}`
      : `Uczeń: ${lesson.studentName}`
  return (
    <div className="mt-2 text-muted-foreground">
      <p>{`${lesson.subject.name} · ${lesson.level.name}`}</p>
      <p className="text-sm">{`${formatLessonTime(lesson.start, lesson.length)} · ${other}`}</p>
    </div>
  )
}

/** Why the lesson's data can't be shown, with the way back to the dashboard. */
export function Refusal({
  code,
  user,
  notFound,
}: {
  code: DomainErrorCode
  user: User
  /** What 'not-found' means on this page. */
  notFound: string
}) {
  return (
    <Card>
      <p>{code === 'not-found' ? notFound : domainErrorMessages[code]}</p>
      <Link
        to={dashboardPathFor(user)}
        className="mt-3 inline-block text-primary underline-offset-4 hover:underline"
      >
        Wróć do panelu
      </Link>
    </Card>
  )
}
