import { useState } from 'react'
import { Clock, Video, VideoOff } from 'lucide-react'
import { Link } from 'react-router'
import { formatLessonTime, formatStartsIn } from '@/app/format'
import { lessonRoomUrl } from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'
import type { LessonView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'
import { cn } from '@/lib/utils'

/**
 * The one thing that matters next: the nearest scheduled lesson, in ink,
 * with the way into its room.
 */
export function NextLessonBanner({ lessons, side }: { lessons: LessonView[] | null; side: Role }) {
  const [now] = useState(() => new Date())
  const next = lessons?.find((each) => each.status === 'scheduled')
  if (next === undefined) return null
  const other = side === 'student' ? next.tutorName : next.studentName

  return (
    <section
      aria-label="Następna lekcja"
      className="grid gap-6 rounded-[24px] bg-primary p-6 text-primary-foreground sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
    >
      <div className="grid gap-2">
        <p className="text-sm font-semibold opacity-85">
          {`Następna lekcja · ${formatStartsIn(next.start, now)}`}
        </p>
        <p className="font-heading text-[28px] leading-tight font-semibold tracking-[-0.01em] sm:text-[32px]">
          {`${next.subject.name} · ${next.level.name}`}
        </p>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] opacity-90">
          <span>{other}</span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden />
            {formatLessonTime(next.start, next.length)}
          </span>
          <span className="flex items-center gap-1.5">
            {next.recorded ? (
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
            ) : (
              <VideoOff className="size-4" aria-hidden />
            )}
            {next.recorded ? 'Nagrywana · notatki i quiz' : 'Bez nagrywania'}
          </span>
        </p>
      </div>
      <Link
        to={lessonRoomUrl(next.id)}
        aria-label={`Otwórz pokój lekcji: ${next.subject.name}`}
        className={cn(buttonVariants({ size: 'lg' }), 'bg-card text-primary hover:bg-card/90')}
      >
        <Video data-icon="inline-start" aria-hidden />
        Otwórz pokój lekcji
      </Link>
    </section>
  )
}
