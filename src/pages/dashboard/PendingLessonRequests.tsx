import { Link } from 'react-router'
import { formatDateTime, formatLessonTime, formatPrice } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import { useLessonRequests } from '@/app/useLessonRequests'
import type { LessonRequestView } from '@/domain/requests'
import type { User } from '@/domain/tutors'

/**
 * The session user's pending Lesson Requests, read-only: the ones a student
 * sent, or the ones a tutor received.
 */
export function PendingLessonRequests({
  user,
  side,
  empty,
}: {
  user: User
  side: 'student' | 'tutor'
  empty: string
}) {
  const requests = useLessonRequests(user.id)
  if (requests === null) return <p>Wczytujemy…</p>

  const pending = requests.filter(
    (each) =>
      each.status === 'pending' &&
      (side === 'student' ? each.studentId === user.id : each.tutorId === user.id),
  )
  if (pending.length === 0) return <p>{empty}</p>

  return (
    <ul className="mt-1 grid gap-3">
      {pending.map((request) => (
        <RequestItem key={request.id} request={request} side={side} />
      ))}
    </ul>
  )
}

function RequestItem({ request, side }: { request: LessonRequestView; side: 'student' | 'tutor' }) {
  return (
    <li className="rounded-lg border bg-background p-3 text-foreground">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        {side === 'student' ? (
          <Link
            to={tutorProfileUrl(request.tutorId)}
            className="font-medium underline-offset-4 hover:underline"
          >
            {request.tutorName}
          </Link>
        ) : (
          <p className="font-medium">{request.studentName}</p>
        )}
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
          Oczekuje na odpowiedź
        </span>
      </div>
      <p className="mt-1 text-sm">{`${request.subject.name} · ${request.level.name}`}</p>
      <p className="text-sm">{formatLessonTime(request.start, request.length)}</p>
      <p className="text-sm text-muted-foreground">
        {`${String(request.length)} min · ${formatPrice(request.price)}`}
      </p>
      {request.message !== null && (
        <blockquote className="mt-2 border-l-2 pl-3 text-sm whitespace-pre-line text-muted-foreground">
          {request.message}
        </blockquote>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {side === 'student'
          ? `Korepetytor może odpowiedzieć do ${formatDateTime(request.expiresAt)}.`
          : `Prośba wygaśnie ${formatDateTime(request.expiresAt)}, jeśli nie odpowiesz.`}
      </p>
    </li>
  )
}
