import { useId, type ReactNode } from 'react'

/** A titled card on a dashboard. */
export function DashboardSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border bg-card p-5 text-card-foreground"
    >
      <h2 id={headingId} className="font-semibold">
        {title}
      </h2>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </section>
  )
}
