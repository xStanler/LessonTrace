import { Eye } from 'lucide-react'

/** Marks a screen whose data is a sample: the feature isn't in the demo yet. */
export function PreviewNotice({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-2.5 rounded-xl border border-dashed bg-card px-4 py-3 text-sm text-muted-foreground">
      <Eye className="size-4 shrink-0" aria-hidden />
      {children}
    </p>
  )
}
