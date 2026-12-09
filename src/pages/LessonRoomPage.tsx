import { Video } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { formatLessonTime } from '@/app/format'
import { dashboardPathFor, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { RecordingWarning } from '@/components/RecordingWarning'
import { buttonVariants } from '@/components/ui/button'
import type { User } from '@/domain/tutors'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * The placeholder lesson room behind "Join lesson": where the live lesson
 * will happen. Only the lesson's tutor and student can enter.
 */
export function LessonRoomPage() {
  const { lessonId = '' } = useParams()
  const { user } = useSession()
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pokój lekcji</h1>
      {user === null ? (
        <div className="mt-6 rounded-xl border bg-card p-6 text-card-foreground">
          <p>Zaloguj się, aby dołączyć do lekcji.</p>
          <Link to={paths.logInAs} className={`${buttonVariants()} mt-4`}>
            Wybierz użytkownika
          </Link>
        </div>
      ) : (
        <Room lessonId={lessonId} user={user} />
      )}
    </div>
  )
}

function Room({ lessonId, user }: { lessonId: string; user: User }) {
  const room = useDataSourceQuery((ds) => ds.enterLessonRoom(lessonId), [lessonId, user.id])
  const back = (
    <Link to={dashboardPathFor(user)} className={`${buttonVariants({ variant: 'outline' })} mt-4`}>
      Wróć do panelu
    </Link>
  )

  if (room.status === 'loading') return <PageSkeleton />
  if (room.status === 'refused') {
    return (
      <div className="mt-6 rounded-xl border bg-card p-6 text-card-foreground">
        <p role="alert">{domainErrorMessages[room.code]}</p>
        {back}
      </div>
    )
  }

  const lesson = room.value
  const isTutor = lesson.tutorId === user.id
  return (
    <div className="mt-6 grid gap-4">
      <section
        aria-label="Lekcja"
        className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
      >
        <p className="text-sm text-muted-foreground">{isTutor ? 'Uczeń' : 'Korepetytor'}</p>
        <p className="font-medium">{isTutor ? lesson.studentName : lesson.tutorName}</p>
        <p className="mt-2 text-sm">{`${lesson.subject.name} · ${lesson.level.name}`}</p>
        <p className="text-sm">{formatLessonTime(lesson.start, lesson.length)}</p>
      </section>
      {!lesson.recorded && <RecordingWarning />}
      <div className="grid aspect-video place-items-center rounded-xl border border-dashed bg-muted p-6 text-center text-muted-foreground">
        <div className="grid justify-items-center gap-2">
          <Video className="size-10" aria-hidden />
          <p className="font-medium text-foreground">Tu odbędzie się lekcja na żywo</p>
          <p className="max-w-md text-sm">
            To wersja demonstracyjna: wideo i tablica pojawią się w kolejnej wersji LessonTrace.
          </p>
        </div>
      </div>
      <div>{back}</div>
    </div>
  )
}
