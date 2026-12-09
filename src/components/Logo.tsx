import { cn } from '@/lib/utils'

/** The mark: an ink tile, the dotted trace a lesson leaves, and the highlighter dot at its end. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 34 34" fill="none" className={cn('size-8.5 shrink-0', className)}>
      <rect width="34" height="34" rx="10" className="fill-[#2B4BB0]" />
      <path
        d="M7 23c3.5 0 4.5-10 8.5-10s3.5 7 7 7c1.6 0 2.8-1.3 3.5-3"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="0.1 4.6"
      />
      <circle cx="26.5" cy="14.5" r="3" className="fill-ai" />
    </svg>
  )
}

/** The mark and the wordmark, "Trace" in ink. */
export function Logo({ className, hideWordmarkOnPhones }: { className?: string; hideWordmarkOnPhones?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span
        className={cn(
          'font-heading text-[21px] font-semibold tracking-[-0.01em] text-foreground',
          hideWordmarkOnPhones && 'max-sm:sr-only',
        )}
      >
        Lesson<span className="text-primary">Trace</span>
      </span>
    </span>
  )
}
