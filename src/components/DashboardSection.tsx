import type { ReactNode } from 'react'

/** A titled card on a dashboard. */
export function DashboardSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border bg-card p-5 text-card-foreground">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </section>
  )
}
