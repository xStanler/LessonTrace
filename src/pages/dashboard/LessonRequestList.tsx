import { Link } from 'react-router'
import { formatDateTime, formatLessonTime, formatPrice, formatSeriesWeekly } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import { RecordingWarning } from '@/components/RecordingWarning'
import { StatusPill, type StatusLook } from '@/components/StatusPill'
import type { LessonRequestStatus, LessonRequestView } from '@/domain/requests'
import { SeriesRequestDetails } from './SeriesRequestDetails'
import { StudentRequestAnswer } from './StudentRequestAnswer'
import { TutorRequestAnswer } from './TutorRequestAnswer'
import type { Role } from '@/domain/tutors'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

const statusLooks: Record<LessonRequestStatus, StatusLook> = {
  pending: { label: 'Oczekuje na odpowiedź' },
  approved: { label: 'Zaakceptowana', tone: 'positive' },
  declined: { label: 'Odrzucona', tone: 'negative' },
  countered: { label: 'Propozycja innego terminu', tone: 'attention' },
  'counter-declined': { label: 'Propozycja terminu odrzucona' },
  withdrawn: { label: 'Wycofana' },
  expired: { label: 'Wygasła' },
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
  side: Role
  empty: string
  /** Called after either side answered or withdrew a request. */
  onAnswered?: () => void
}) {
  if (requests === null) return <ListSkeleton />
  if (requests.length === 0) return <p>{empty}</p>

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {requests.map((request) => (
        <RequestItem key={request.id} request={request} side={side} onAnswered={onAnswered} />
      ))}
    </motion.ul>
  )
}

function RequestItem({
  request,
  side,
  onAnswered,
}: {
  request: LessonRequestView
  side: Role
  onAnswered?: () => void
}) {
  const { actions } = request
  const tutorAnswers = actions.approve || actions.decline || actions.counterPropose
  const studentAnswers =
    actions.withdraw || actions.acceptCounterProposal || actions.declineCounterProposal

  return (
    <li
      aria-label={`${side === 'student' ? request.tutorName : request.studentName}, ${request.subject.name}, ${formatLessonTime(request.start, request.length)}`}
      className="rounded-2xl border bg-card p-5 text-card-foreground"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        {side === 'student' ? (
          <Link
            to={tutorProfileUrl(request.tutorId)}
            className="text-base font-semibold text-foreground underline-offset-4 hover:underline"
          >
            {request.tutorName}
          </Link>
        ) : (
          <p className="text-base font-semibold text-foreground">{request.studentName}</p>
        )}
        <StatusPill look={statusLooks[request.status]} />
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
      {studentAnswers && <StudentRequestAnswer request={request} onAnswered={onAnswered} />}
    </li>
  )
}

/** Who has to answer an open request, and by when. */
function expiryNote(request: LessonRequestView, side: Role): string {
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
    <div className="mt-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-foreground">
      <p className="font-medium">
        {`Proponowany termin: ${formatLessonTime(proposal.start, request.length)}`}
      </p>
      {proposal.series !== undefined && <p>{formatSeriesWeekly(proposal.start, request.length)}</p>}
    </div>
  )
}

/** The student's message and every message attached since, oldest first. */
function Messages({ request, side }: { request: LessonRequestView; side: Role }) {
  const authorLabel = (from: Role) =>
    from === side ? 'Ty' : from === 'tutor' ? request.tutorName : request.studentName
  const messages = [
    ...(request.message === null
      ? []
      : [{ from: 'student' as const, text: request.message, sentAt: request.createdAt }]),
    ...request.messages,
  ]
  if (messages.length === 0) return null

  return (
    <div className="mt-2 grid gap-2">
      {messages.map((message) => (
        <figure key={`${message.from}-${message.sentAt}`} className="rounded-lg bg-muted px-3 py-2 text-sm">
          <figcaption className="text-xs text-muted-foreground">
            {authorLabel(message.from)}:
          </figcaption>
          <blockquote className="whitespace-pre-line text-muted-foreground">{message.text}</blockquote>
        </figure>
      ))}
    </div>
  )
}
