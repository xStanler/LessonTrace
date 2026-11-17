import { cn } from '@/lib/utils'

/** How a status reads at a glance. */
export type StatusTone = 'neutral' | 'positive' | 'negative' | 'attention'

const toneStyles: Record<StatusTone, string> = {
  neutral: 'bg-secondary text-secondary-foreground',
  positive: 'bg-primary/10 text-primary',
  negative: 'bg-destructive/10 text-destructive',
  attention: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200',
}

/** What a list shows for one status: its Polish label and tone. */
export interface StatusLook {
  label: string
  tone?: StatusTone
}

/**
 * The status of a request, proposal, lesson or Lesson Series as a small
 * pill. Each list maps its statuses to a `StatusLook`.
 */
export function StatusPill({ look, className }: { look: StatusLook; className?: string }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs',
        toneStyles[look.tone ?? 'neutral'],
        className,
      )}
    >
      {look.label}
    </span>
  )
}
