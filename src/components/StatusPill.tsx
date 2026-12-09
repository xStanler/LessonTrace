import { cn } from '@/lib/utils'

/** How a status reads at a glance. */
export type StatusTone = 'neutral' | 'positive' | 'negative' | 'attention'

const toneStyles: Record<StatusTone, string> = {
  neutral: 'bg-secondary text-secondary-foreground',
  positive: 'bg-success-soft text-success',
  negative: 'bg-destructive-soft text-destructive',
  attention: 'bg-warning-soft text-warning',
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
        'inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        toneStyles[look.tone ?? 'neutral'],
        className,
      )}
    >
      {/* The dot keeps the tone readable where colour alone isn't. */}
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {look.label}
    </span>
  )
}
