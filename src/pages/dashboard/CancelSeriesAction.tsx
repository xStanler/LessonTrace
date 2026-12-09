import { useState } from 'react'
import { CalendarX } from 'lucide-react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import type { LessonSeriesView } from '@/domain/lessons'
import { formatDays } from '@/app/format'
import { FREE_CANCELLATION_DAYS } from '@/domain/policy'

/**
 * Cancelling a whole active Lesson Series, after confirming: it gains no
 * more lessons, and its lessons to come are removed or, inside the Late
 * Cancellation window, follow the single-lesson rules.
 */
export function CancelSeriesAction({
  series,
  onCancelled,
}: {
  series: LessonSeriesView
  onCancelled: () => void
}) {
  const dataSource = useDataSource()
  const [confirming, setConfirming] = useState(false)
  const { error, pending, run, clearError } = useDomainAction()

  if (series.status !== 'active') return null

  if (!confirming) {
    return (
      <Button
        size="sm"
        variant="outline"
        className="mt-3 mr-2"
        onClick={() => {
          setConfirming(true)
        }}
      >
        <CalendarX aria-hidden />
        Zakończ cykl
      </Button>
    )
  }

  return (
    <div className="mt-3 grid gap-3 rounded-xl bg-muted p-4">
      <p className="text-sm">
        {`Lekcje tego cyklu za więcej niż ${formatDays(FREE_CANCELLATION_DAYS)} znikną z grafiku, a minione zostaną. Lekcje za mniej niż ${formatDays(FREE_CANCELLATION_DAYS)} podlegają zasadom późnego odwołania: korepetytor odwołuje je jako późne odwołania, a uczeń wysyła korepetytorowi prośby o ich odwołanie.`}
      </p>
      <FormError code={error} />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() => {
            void run(() => dataSource.cancelLessonSeries(series.id)).then((done) => {
              if (done) onCancelled()
            })
          }}
        >
          Tak, zakończ cykl
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            setConfirming(false)
            clearError()
          }}
        >
          Wróć
        </Button>
      </div>
    </div>
  )
}
