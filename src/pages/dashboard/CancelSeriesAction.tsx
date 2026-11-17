import { useState } from 'react'
import { CalendarX } from 'lucide-react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import type { LessonSeriesView } from '@/domain/lessons'

/**
 * Cancelling a whole active Lesson Series, after confirming: its future
 * lessons are removed and no more are created.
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
    <div className="mt-3 grid gap-2 rounded-md border p-3">
      <p className="text-sm">
        {`Wszystkie przyszłe lekcje tego cyklu (${String(series.upcomingLessons.length)}) znikną z grafiku. Minione lekcje zostaną.`}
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
