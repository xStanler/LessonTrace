import { useId, useState } from 'react'
import { Link } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { formatDateTime, formatLessonTime, formatPrice } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import { RecordingWarning } from '@/components/RecordingWarning'
import { SeriesRequestDetails } from './SeriesRequestDetails'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { isDomainError } from '@/domain/errors'
import type { LessonRequestStatus, LessonRequestView } from '@/domain/requests'
import { cn } from '@/lib/utils'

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
}

/**
 * Lesson Requests with their messages: the tutor's pending ones to approve
 * or decline, or every request a student sent, with its status.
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
  /** Called after the tutor approved or declined a request. */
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
      <Messages request={request} side={side} />
      {request.status === 'pending' && !request.recorded && <RecordingWarning className="mt-2" />}
      {request.status === 'pending' && (
        <p className="mt-2 text-xs text-muted-foreground">
          {side === 'student'
            ? `Korepetytor może odpowiedzieć do ${formatDateTime(request.expiresAt)}.`
            : `Prośba wygaśnie ${formatDateTime(request.expiresAt)}, jeśli nie odpowiesz.`}
        </p>
      )}
      {side === 'tutor' && request.status === 'pending' && (
        <TutorAnswer request={request} onAnswered={onAnswered} />
      )}
    </li>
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

/** Approve, or decline with an optional message to the student. */
function TutorAnswer({
  request,
  onAnswered,
}: {
  request: LessonRequestView
  onAnswered?: () => void
}) {
  const dataSource = useDataSource()
  const messageId = useId()
  const [declining, setDeclining] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function answer(send: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await send()
      onAnswered?.()
    } catch (caught) {
      if (!isDomainError(caught)) throw caught
      setError(domainErrorMessages[caught.code])
      setBusy(false)
    }
  }

  return (
    <div className="mt-3">
      {declining ? (
        <div className="grid gap-2">
          <label htmlFor={messageId} className="text-sm font-medium">
            Wiadomość dla ucznia (opcjonalnie)
          </label>
          <Textarea
            id={messageId}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value)
            }}
            rows={3}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={busy}
              onClick={() => {
                void answer(() => dataSource.declineLessonRequest(request.id, message))
              }}
            >
              Odrzuć prośbę
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setDeclining(false)
              }}
            >
              Anuluj
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              void answer(() => dataSource.approveLessonRequest(request.id))
            }}
          >
            {(request.clashingStarts ?? []).length > 0
              ? 'Zaakceptuj bez kolidujących terminów'
              : 'Zaakceptuj'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setDeclining(true)
            }}
          >
            Odrzuć
          </Button>
        </div>
      )}
      {error !== null && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
