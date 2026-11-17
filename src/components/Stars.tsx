import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

/** 1–5 stars, read out as "4 na 5 gwiazdek". */
export function Stars({ stars, className }: { stars: number; className?: string }) {
  const filled = Math.round(stars)
  return (
    <span
      role="img"
      aria-label={`${String(filled)} na 5 gwiazdek`}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {[1, 2, 3, 4, 5].map((position) => (
        <Star
          key={position}
          aria-hidden
          className={cn(
            'size-4',
            position <= filled
              ? 'fill-amber-400 text-amber-400 dark:fill-amber-300 dark:text-amber-300'
              : 'fill-transparent text-muted-foreground/40',
          )}
        />
      ))}
    </span>
  )
}
