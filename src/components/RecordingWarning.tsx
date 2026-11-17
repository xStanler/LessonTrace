import { useId } from 'react'
import { VideoOff } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * The Recording Consent warning: a lesson where either side has no Recording
 * Consent won't be recorded, so there will be no Lesson Notes or Quiz, at the
 * same price. Shown at booking time and before the lesson.
 */
export function RecordingWarning({ className }: { className?: string }) {
  const titleId = useId()

  return (
    <div
      role="note"
      aria-labelledby={titleId}
      className={cn(
        'flex gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
        className,
      )}
    >
      <VideoOff className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>
        <p id={titleId} className="font-medium">
          Ta lekcja nie będzie nagrywana
        </p>
        <p className="mt-0.5">
          Uczeń lub korepetytor nie wyraził zgody na nagrywanie, więc po lekcji nie będzie notatek
          ani quizu. Cena się nie zmienia.
        </p>
      </div>
    </div>
  )
}
