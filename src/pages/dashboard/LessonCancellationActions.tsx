import { useId, useState } from 'react'
import { CalendarX, UserX } from 'lucide-react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { LateCancellationRequestView } from '@/domain/cancellation'
import type { LessonView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'
import { formatDays } from '@/app/format'
import { FREE_CANCELLATION_DAYS } from '@/domain/policy'

type Step = 'confirm-cancel' | 'request' | 'confirm-no-show' | null

/**
 * What the session user may do to call a lesson off, as the DataSource says
 * (`lesson.cancellation`, `lesson.canMarkNoShow`): cancel it, cancel it late
 * (the tutor), ask the tutor to cancel it (the student, inside 2 days), or
 * mark a No-show (the tutor, 15 minutes after the start). Each asks for
 * confirmation first.
 */
export function LessonCancellationActions({
  lesson,
  side,
  lateCancellationRequests,
  onChanged,
}: {
  lesson: LessonView
  side: Role
  /** The session user's late-cancellation requests, to show a pending one. */
  lateCancellationRequests: LateCancellationRequestView[] | null
  onChanged: () => void
}) {
  const dataSource = useDataSource()
  const messageId = useId()
  const [step, setStep] = useState<Step>(null)
  const [message, setMessage] = useState('')
  const { error, pending, run, clearError } = useDomainAction()

  const waiting = lateCancellationRequests?.some(
    (each) => each.lessonId === lesson.id && each.status === 'pending',
  )
  const otherSide = side === 'student' ? lesson.tutorName : lesson.studentName

  async function act(change: () => Promise<unknown>) {
    if (await run(change)) {
      setStep(null)
      onChanged()
    }
  }

  function back() {
    setStep(null)
    clearError()
  }

  const backButton = (
    <Button size="sm" variant="ghost" disabled={pending} onClick={back}>
      Wróć
    </Button>
  )

  if (step === 'confirm-cancel') {
    return (
      <div className="mt-3 grid gap-3 rounded-xl bg-muted p-4">
        <p className="text-sm">
          {lesson.cancellation === 'late-cancel'
            ? `Do lekcji zostało mniej niż ${formatDays(FREE_CANCELLATION_DAYS)}, więc to będzie późne odwołanie, widoczne na Twoim profilu.`
            : `Lekcja zostanie odwołana, a ${otherSide} dostanie powiadomienie.`}
        </p>
        <FormError code={error} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              void act(() => dataSource.cancelLesson(lesson.id))
            }}
          >
            Tak, odwołaj
          </Button>
          {backButton}
        </div>
      </div>
    )
  }

  if (step === 'request') {
    return (
      <div className="mt-3 grid gap-3 rounded-xl bg-muted p-4">
        <p className="text-sm">
          {`Do lekcji zostało mniej niż ${formatDays(FREE_CANCELLATION_DAYS)}, więc o odwołaniu decyduje korepetytor. Do czasu jego odpowiedzi lekcja pozostaje w grafiku.`}
        </p>
        <label htmlFor={messageId} className="text-sm font-medium">
          Wiadomość dla korepetytora (opcjonalnie)
        </label>
        <Textarea
          id={messageId}
          value={message}
          rows={3}
          onChange={(event) => {
            setMessage(event.target.value)
          }}
        />
        <FormError code={error} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              void act(() => dataSource.requestLateCancellation(lesson.id, message))
            }}
          >
            Wyślij prośbę o odwołanie
          </Button>
          {backButton}
        </div>
      </div>
    )
  }

  if (step === 'confirm-no-show') {
    return (
      <div className="mt-3 grid gap-3 rounded-xl bg-muted p-4">
        <p className="text-sm">
          {`${otherSide} nie dołączył(a) do lekcji? Nieobecność zobaczycie tylko Ty i uczeń.`}
        </p>
        <FormError code={error} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              void act(() => dataSource.markNoShow(lesson.id))
            }}
          >
            Tak, oznacz
          </Button>
          {backButton}
        </div>
      </div>
    )
  }

  return (
    <>
      {waiting === true && side === 'student' && (
        <p className="mt-2 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
          Prośba o odwołanie czeka na odpowiedź korepetytora.
        </p>
      )}
      {(lesson.cancellation === 'cancel' || lesson.cancellation === 'late-cancel') && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3 mr-2"
          onClick={() => {
            setStep('confirm-cancel')
          }}
        >
          <CalendarX aria-hidden />
          Odwołaj lekcję
        </Button>
      )}
      {lesson.cancellation === 'request-late-cancellation' && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3 mr-2"
          onClick={() => {
            setStep('request')
          }}
        >
          <CalendarX aria-hidden />
          Poproś o odwołanie
        </Button>
      )}
      {lesson.canMarkNoShow && (
        <Button
          size="sm"
          variant="outline"
          className="mt-3 mr-2"
          onClick={() => {
            setStep('confirm-no-show')
          }}
        >
          <UserX aria-hidden />
          Oznacz nieobecność ucznia
        </Button>
      )}
    </>
  )
}
