import type { ReactNode } from 'react'

/** A broken trace: the logo's dotted path, cut off with a cross. */
function BrokenTrace() {
  return (
    <svg aria-hidden viewBox="0 0 220 90" className="h-auto w-56">
      <path
        d="M8 70C30 40 40 8 60 14S80 52 100 54 130 10 160 10 178 30 186 40"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="0 12"
      />
      <circle cx="200" cy="42" r="8" fill="var(--ai)" />
      <path d="M188 64l20 20M208 64l-20 20" stroke="var(--muted-foreground)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}

/** The frame for a page that can't be shown: 404 or a failure. */
export function ErrorScreen({
  code,
  title,
  children,
  actions,
}: {
  code: string
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <div className="mx-auto grid max-w-2xl justify-items-center px-4 py-20 text-center sm:py-28">
      <BrokenTrace />
      <p className="mt-6 text-sm font-semibold text-primary">{code}</p>
      <h1 className="mt-2 text-[36px] leading-tight tracking-[-0.025em] text-balance sm:text-[52px]">{title}</h1>
      <div className="mt-4 max-w-lg text-lg text-muted-foreground">{children}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
    </div>
  )
}
