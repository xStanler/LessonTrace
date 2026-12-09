import type { ReactNode } from 'react'
import { Highlighter } from 'lucide-react'

/**
 * The frame of the account pages: the promise on the left, with a real
 * looking slice of Lesson Notes, and the form in a card on the right.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-304 gap-10 px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_552px] lg:gap-16 lg:py-16">
      <div className="grid content-start gap-6 max-lg:hidden">
        <p className="font-heading text-[44px] leading-[1.05] font-semibold tracking-[-0.025em] text-balance">
          Każda lekcja zostawia <span className="highlight">ślad</span>.
        </p>
        <p className="max-w-md text-lg text-muted-foreground">
          Po każdej nagranej lekcji dostajesz notatki i krótki quiz. Dla uczniów LessonTrace jest bezpłatny.
        </p>
        <div aria-hidden className="max-w-md rounded-2xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ai px-2.5 py-0.5 font-semibold text-ai-foreground">
              <Highlighter className="size-3.5" />
              Notatki z lekcji
            </span>
            <span className="text-muted-foreground">Angielski · Liceum</span>
          </div>
          <p className="mt-3 font-semibold">Present Perfect vs Past Simple</p>
          <p className="mt-2 text-sm text-muted-foreground">
            „I have lived in Kraków since 2019” — czynność trwa do dziś, więc Present Perfect.
          </p>
        </div>
      </div>
      <div className="rounded-[24px] border bg-card p-6 text-card-foreground shadow-card sm:p-9">{children}</div>
    </div>
  )
}
