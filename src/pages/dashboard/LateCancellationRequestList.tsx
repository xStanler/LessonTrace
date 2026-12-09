import { useId, useState } from 'react'
import { formatLessonTime } from '@/app/format'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { StatusPill, type StatusLook } from '@/components/StatusPill'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type {
  LateCancellationRequestStatus,
  LateCancellationRequestView,
} from '@/domain/cancellation'
import type { Role } from '@/domain/tutors'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

const statusLooks: Record<LateCancellationRequestStatus, StatusLook> = {
  pending: { label: 'Oczekuje na odpowiedź' },
  approved: { label: 'Zaakceptowana', tone: 'positive' },
  declined: { label: 'Odrzucona', tone: 'negative' },
  lapsed: { label: 'Wygasła, bo lekcja się rozpoczęła' },
}

/**
 * Late-cancellation requests with their lesson and messages: the tutor's
 * pending ones to approve or decline, or every one the student sent.
 */
export function LateCancellationRequestList({
  requests,
  side,
  empty,
  onAnswered,
}: {
  requests: LateCancellationRequestView[] | null
  side: Role
  empty: string
  onAnswered?: () => void
}) {
  if (requests === null) return <ListSkeleton />
  if (requests.length === 0) return <p>{empty}</p>

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {requests.map((request) => (
        <li
          key={request.id}
          aria-label={`${side === 'student' ? request.lesson.tutorName : request.lesson.studentName}, ${request.lesson.subject.name}, ${formatLessonTime(request.lesson.start, request.lesson.length)}`}
          className="rounded-2xl border bg-card p-5 text-card-foreground"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="font-medium">
              {side === 'student' ? request.lesson.tutorName : request.lesson.studentName}
            </p>
            <StatusPill look={statusLooks[request.status]} />
          </div>
          <p className="mt-1 text-sm">{`${request.lesson.subject.name} · ${request.lesson.level.name}`}</p>
          <p className="text-sm">{formatLessonTime(request.lesson.start, request.lesson.length)}</p>
          <Messages request={request} side={side} />
          {request.canAnswer && (
            <TutorAnswer request={request} onAnswered={onAnswered} />
          )}
        </li>
      ))}
    </motion.ul>
  )
}

/** The student's message and the tutor's answer, oldest first. */
function Messages({
  request,
  side,
}: {
  request: LateCancellationRequestView
  side: Role
}) {
  const authorLabel = (from: Role) =>
    from === side ? 'Ty' : from === 'tutor' ? request.lesson.tutorName : request.lesson.studentName
  const messages = [
    ...(request.message === null ? [] : [{ from: 'student' as const, text: request.message, sentAt: request.createdAt }]),
    ...request.messages,
  ]
  if (messages.length === 0) return null

  return (
    <div className="mt-2 grid gap-2">
      {messages.map((message) => (
        <figure key={`${message.from}-${message.sentAt}`} className="rounded-lg bg-muted px-3 py-2 text-sm">
          <figcaption className="text-xs text-muted-foreground">{authorLabel(message.from)}:</figcaption>
          <blockquote className="whitespace-pre-line text-muted-foreground">{message.text}</blockquote>
        </figure>
      ))}
    </div>
  )
}

/** Approve (the lesson is cancelled, not counted against the tutor) or decline with a message. */
function TutorAnswer({
  request,
  onAnswered,
}: {
  request: LateCancellationRequestView
  onAnswered?: () => void
}) {
  const dataSource = useDataSource()
  const messageId = useId()
  const [declining, setDeclining] = useState(false)
  const [message, setMessage] = useState('')
  const { error, pending, run } = useDomainAction()

  async function answer(change: () => Promise<unknown>) {
    if (await run(change)) onAnswered?.()
  }

  return (
    <div className="mt-3 grid gap-2">
      {declining ? (
        <>
          <label htmlFor={messageId} className="text-sm font-medium">
            Wiadomość dla ucznia (opcjonalnie)
          </label>
          <Textarea
            id={messageId}
            value={message}
            rows={3}
            onChange={(event) => {
              setMessage(event.target.value)
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => {
                void answer(() => dataSource.declineLateCancellationRequest(request.id, message))
              }}
            >
              Odmów odwołania
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setDeclining(false)
              }}
            >
              Wróć
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Jeśli się zgodzisz, lekcja zostanie odwołana, a odwołanie nie będzie liczone na Twoim
            profilu. Jeśli odmówisz, lekcja zostaje w grafiku.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={pending}
              onClick={() => {
                void answer(() => dataSource.approveLateCancellationRequest(request.id))
              }}
            >
              Zgódź się na odwołanie
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setDeclining(true)
              }}
            >
              Odmów
            </Button>
          </div>
        </>
      )}
      <FormError code={error} />
    </div>
  )
}
