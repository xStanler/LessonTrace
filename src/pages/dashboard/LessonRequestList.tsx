import { Link } from 'react-router'
import { formatDateTime, formatLessonTime, formatPrice, formatSeriesWeekly } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import { RecordingWarning } from '@/components/RecordingWarning'
import type { LessonRequestStatus, LessonRequestView } from '@/domain/requests'
import { cn } from '@/lib/utils'
import { SeriesRequestDetails } from './SeriesRequestDetails'
import { StudentRequestAnswer } from './StudentRequestAnswer'
import { TutorRequestAnswer } from './TutorRequestAnswer'

const statusLabels: Record<LessonRequestStatus, string> = {
  pending: 'Oczekuje na odpowiedź',
  approved: 'Zaakceptowana',
  declined: 'Odrzucona',
  countered: 'Propozycja innego terminu',
  'counter-declined': 'Propozycja terminu odrzucona',
  withdrawn: 'Wycofana',
  expired: 'Wygasła',
}

const statusStyles: Partial<Record<LessonRequestStatus, string>> = {
  approved: 'bg-primary/10 text-primary',
  declined: 'bg-destructive/10 text-destructive',
  countered:
    'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200',
}

/** Whether the request still waits for an answer from either side. */
function isOpen(request: LessonRequestView): boolean {
  return (
    request.status === 'pending' ||
    request.status === 'countered' ||
    request.status === 'counter-declined'
  )
}

/**
 * Lesson Requests with their messages: the tutor's open ones to answer, or
 * every request a student sent, with its status and the student's answers
 * (withdraw, accept or decline a Counter-proposal).
 */
export function LessonRequestList({
  requests,
  side,
  empty,
  onAnswered,
}: {
  requests: LessonRequestView[] | null
  side: 'student' | 'tutor'
  empty: string
  /** Called after either side answered or withdrew a request. */
  onAnswered?: () => void
}) {
  if (requests === null) return <p>Wczytujemy…</p>
  if (requests.length === 0) return <p>{empty}</p>

  return (
    <ul className="mt-1 grid gap-3">
      {requests.map((request) => (
        <RequestItem key={request.id} request={request} side={side} onAnswered={onAnswered} />
      ))}
    </ul>
  )
}

function RequestItem({
  request,
  side,
  onAnswered,
}: {
  request: LessonRequestView
  side: 'student' | 'tutor'
  onAnswered?: () => void
}) {
  const tutorAnswers =
    side === 'tutor' && (request.status === 'pending' || request.status === 'counter-declined')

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
        <span
          className={cn(
            'rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground',
            statusStyles[request.status],
          )}
        >
          {statusLabels[request.status]}
        </span>
      </div>
      <p className="mt-1 text-sm">{`${request.subject.name} · ${request.level.name}`}</p>
      <p className="text-sm">{formatLessonTime(request.start, request.length)}</p>
      <SeriesRequestDetails request={request} side={side} />
      <p className="text-sm text-muted-foreground">
        {`${String(request.length)} min · ${formatPrice(request.price)}${request.series === undefined ? '' : ' za lekcję'}`}
      </p>
      <CounterProposalDetails request={request} />
      <Messages request={request} side={side} />
      {isOpen(request) && !request.recorded && <RecordingWarning className="mt-2" />}
      {side === 'tutor' && request.status === 'counter-declined' && (
        <p className="mt-2 text-sm">
          Uczeń odrzucił Twoją propozycję. Zaakceptuj albo odrzuć pierwotny termin.
        </p>
      )}
      {side === 'tutor' && request.status === 'countered' && (
        <p className="mt-2 text-sm font-medium">Czeka na odpowiedź ucznia</p>
      )}
      {isOpen(request) && (
        <p className="mt-2 text-xs text-muted-foreground">{expiryNote(request, side)}</p>
      )}
      {tutorAnswers && <TutorRequestAnswer request={request} onAnswered={onAnswered} />}
      {side === 'student' && <StudentRequestAnswer request={request} onAnswered={onAnswered} />}
    </li>
  )
}

/** Who has to answer an open request, and by when. */
function expiryNote(request: LessonRequestView, side: 'student' | 'tutor'): string {
  const by = formatDateTime(request.expiresAt)
  if (request.status === 'countered') {
    return side === 'student'
      ? `Odpowiedz do ${by}, inaczej prośba wygaśnie.`
      : `Uczeń może odpowiedzieć do ${by}.`
  }
  return side === 'student'
    ? `Korepetytor może odpowiedzieć do ${by}.`
    : `Prośba wygaśnie ${by}, jeśli nie odpowiesz.`
}

/** The time the tutor proposed while their Counter-proposal is open. */
function CounterProposalDetails({ request }: { request: LessonRequestView }) {
  const proposal = request.counterProposal
  if (request.status !== 'countered' || proposal === undefined) return null
  return (
    <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-medium">
        {`Proponowany termin: ${formatLessonTime(proposal.start, request.length)}`}
      </p>
      {proposal.series !== undefined && <p>{formatSeriesWeekly(proposal.start, request.length)}</p>}
    </div>
  )
}

/** The student's message and every message attached since, oldest first. */
function Messages({ request, side }: { request: LessonRequestView; side: 'student' | 'tutor' }) {
  const authorLabel = (from: 'student' | 'tutor') =>
    from === side ? 'Ty' : from === 'tutor' ? request.tutorName : request.studentName
  const messages = [
    ...(request.message === null ? [] : [{ from: 'student' as const, text: request.message }]),
    ...request.messages,
  ]
  if (messages.length === 0) return null

  return (
    <div className="mt-2 grid gap-2">
      {messages.map((message, index) => (
        <figure key={index} className="border-l-2 pl-3 text-sm">
          <figcaption className="text-xs text-muted-foreground">
            {authorLabel(message.from)}:
          </figcaption>
          <blockquote className="whitespace-pre-line text-muted-foreground">{message.text}</blockquote>
        </figure>
      ))}
    </div>
  )
}
