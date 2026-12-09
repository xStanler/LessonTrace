import { useId, type ReactNode } from 'react'

/** A titled group on a dashboard: a heading, then its cards. */
export function DashboardSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <h2 id={headingId} className="text-xl">
        {title}
      </h2>
      <div className="mt-3 text-sm text-muted-foreground">{children}</div>
    </section>
  )
}
