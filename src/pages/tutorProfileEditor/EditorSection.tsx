import { useId, type ReactNode } from 'react'

/** A titled card on the profile editor, labelled for assistive technology. */
export function EditorSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="rounded-[22px] border bg-card p-5 text-card-foreground sm:p-7"
    >
      <h2 id={id} className="text-xl">
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}
