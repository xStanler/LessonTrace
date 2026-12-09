import { useState } from 'react'
import { Check, ChevronRight, Mail } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { PreviewNotice } from '@/components/PreviewNotice'
import { StatusPill } from '@/components/StatusPill'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const children = [
  {
    id: 'michal',
    name: 'Michał',
    initials: 'MZ',
    meta: '15 lat · Liceum',
    lessons: [
      { day: 'dziś', time: '17:00', title: 'Matematyka · Matura', detail: 'Anna Kowalska · 60 min · nagrywana', status: 'zaplanowana' },
      { day: 'czw', time: '16:00', title: 'Fizyka · Liceum', detail: 'Tomasz Lewandowski · 60 min · nagrywana', status: 'zaplanowana' },
    ],
    tutors: [
      { initials: 'AK', name: 'Anna Kowalska', detail: 'Matematyka · 9 lekcji · cykl wt 17:00' },
      { initials: 'TL', name: 'Tomasz Lewandowski', detail: 'Fizyka · 3 lekcje · cykl czw 16:00' },
    ],
    progress: [
      { subject: 'Matematyka', scores: [2, 3, 3, 4, 4], note: 'Ostatnio: funkcja kwadratowa, 4/5' },
      { subject: 'Fizyka', scores: [3, 3, 3], note: 'Quiz do lekcji z 3.12 jeszcze nierozwiązany' },
    ],
  },
  {
    id: 'zuzia',
    name: 'Zuzia',
    initials: 'ZZ',
    meta: '13 lat · E8',
    lessons: [{ day: 'pt', time: '15:00', title: 'Angielski · E8', detail: 'Katarzyna Wiśniewska · 45 min · nagrywana', status: 'zaplanowana' }],
    tutors: [{ initials: 'KW', name: 'Katarzyna Wiśniewska', detail: 'Angielski · 4 lekcje' }],
    progress: [{ subject: 'Angielski', scores: [3, 4, 4, 5], note: 'Ostatnio: Present Perfect, 5/5' }],
  },
]

function genitive(name: string) {
  return name === 'Michał' ? 'Michała' : 'Zuzi'
}

/** What a parent sees: their children's lessons, tutors and quiz progress. A sample. */
export function ParentViewPage() {
  const [chosen, setChosen] = useState('michal')
  const child = children.find((each) => each.id === chosen) ?? children[0]

  return (
    <div className="mx-auto grid max-w-304 gap-6 px-4 py-8 sm:px-8 sm:py-10">
      <div>
        <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[40px]">Moje dzieci</h1>
        <p className="mt-1 text-muted-foreground">{`Połączone konta: ${String(children.length)}`}</p>
      </div>
      <PreviewNotice>Podgląd z przykładowymi danymi: konta rodziców pojawią się w kolejnej wersji LessonTrace.</PreviewNotice>

      <div role="group" aria-label="Dziecko" className="flex flex-wrap gap-2">
        {children.map((each) => (
          <button
            key={each.id}
            type="button"
            aria-pressed={each.id === child.id}
            onClick={() => {
              setChosen(each.id)
            }}
            className="flex items-center gap-3 rounded-2xl border bg-card py-2.5 pr-5 pl-2.5 text-left transition-colors hover:bg-muted aria-pressed:border-2 aria-pressed:border-primary"
          >
            <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-secondary font-heading text-sm font-semibold text-secondary-foreground">
              {each.initials}
            </span>
            <span>
              <span className="block font-semibold">{each.name}</span>
              <span className="block text-[13px] text-muted-foreground">{each.meta}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="grid gap-6">
          <section aria-labelledby="child-lessons" className="overflow-hidden rounded-[22px] border bg-card">
            <h2 id="child-lessons" className="border-b px-6 py-4 text-xl">{`Nadchodzące lekcje ${genitive(child.name)}`}</h2>
            <ul>
              {child.lessons.map((lesson) => (
                <li key={lesson.title + lesson.day} className="flex items-center gap-4 border-b px-6 py-4 last:border-b-0">
                  <span className="grid w-14 shrink-0 justify-items-center rounded-xl bg-secondary py-1.5 text-secondary-foreground">
                    <span className="text-[11px]">{lesson.day}</span>
                    <span className="font-heading text-lg leading-tight font-semibold tabular-nums">{lesson.time}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{lesson.title}</span>
                    <span className="block text-sm text-muted-foreground">{lesson.detail}</span>
                  </span>
                  <StatusPill look={{ label: lesson.status, tone: 'neutral' }} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="child-progress" className="rounded-[22px] border bg-card p-6">
            <h2 id="child-progress" className="text-xl">Postępy w quizach</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {child.progress.map((each) => {
                const latest = each.scores.at(-1) ?? 0
                return (
                  <div key={each.subject} className="rounded-2xl border p-5">
                    <p className="flex justify-between font-semibold">
                      {each.subject}
                      <span className="tabular-nums text-muted-foreground">{`${String(latest)}/5`}</span>
                    </p>
                    <div aria-hidden className="mt-4 flex h-16 items-end gap-1.5">
                      {each.scores.map((score, index) => (
                        <span
                          // eslint-disable-next-line react-x/no-array-index-key -- the scores are a fixed sample in time order
                          key={index}
                          className={cn('flex-1 rounded-t-md', index === each.scores.length - 1 ? 'bg-ai' : 'bg-muted')}
                          style={{ height: `${String((score / 5) * 100)}%` }}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">{each.note}</p>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="grid gap-5">
          <section aria-labelledby="child-tutors" className="rounded-[22px] border bg-card p-6">
            <h2 id="child-tutors" className="text-xl">{`Korepetytorzy ${genitive(child.name)}`}</h2>
            <ul className="mt-3 divide-y">
              {child.tutors.map((tutor) => (
                <li key={tutor.name} className="flex items-center gap-3 py-3">
                  <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-secondary font-heading text-sm font-semibold text-secondary-foreground">
                    {tutor.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{tutor.name}</span>
                    <span className="block text-[13px] text-muted-foreground">{tutor.detail}</span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="child-consents" className="rounded-[22px] border bg-card p-6">
            <h2 id="child-consents" className="text-xl">Zgody</h2>
            <dl className="mt-3 grid gap-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt>
                  <span className="block font-semibold">Korzystanie z LessonTrace</span>
                  <span className="text-muted-foreground">potwierdzone 8.12.2026</span>
                </dt>
                <dd><StatusPill look={{ label: 'aktywna', tone: 'positive' }} /></dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt>
                  <span className="block font-semibold">Nagrywanie lekcji</span>
                  <span className="text-muted-foreground">notatki i quizy po lekcjach</span>
                </dt>
                <dd><StatusPill look={{ label: 'włączone', tone: 'positive' }} /></dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

/** A student under 16 waits for a parent's consent before booking. A sample. */
export function ParentConsentPage() {
  const [sentTo, setSentTo] = useState('ewa.zielinska@example.com')
  const [resent, setResent] = useState(false)
  const steps = [
    { label: 'Konto ucznia założone', done: true },
    { label: `Wysłaliśmy prośbę na ${sentTo}`, done: true },
    { label: 'Rodzic potwierdza zgodę', done: false, current: true },
    { label: 'Konto gotowe do umawiania lekcji', done: false },
  ]
  return (
    <div className="mx-auto grid max-w-2xl gap-6 px-4 py-10 sm:py-16">
      <PreviewNotice>Podgląd: zgoda rodzica pojawi się w kolejnej wersji LessonTrace.</PreviewNotice>
      <div className="rounded-[24px] border bg-card p-7 shadow-card sm:p-9">
        <span aria-hidden className="flex size-14 items-center justify-center rounded-2xl bg-warning-soft text-warning">
          <Mail className="size-7" />
        </span>
        <h1 className="mt-6 text-[32px] leading-tight tracking-[-0.02em]">Czekamy na zgodę rodzica</h1>
        <p className="mt-3 text-muted-foreground">
          Masz mniej niż 16 lat, więc poprosiliśmy rodzica o zgodę. Do tego czasu możesz przeglądać korepetytorów, ale nie
          wyślesz prośby o lekcję.
        </p>
        <ol className="mt-6 grid gap-3">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-3">
              <span
                aria-hidden
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border-2',
                  step.done && 'border-success bg-success text-primary-foreground',
                  step.current && 'border-warning',
                  !step.done && !step.current && 'border-dashed',
                )}
              >
                {step.done && <Check className="size-4" />}
              </span>
              <span className={cn(step.current && 'font-semibold', !step.done && !step.current && 'text-muted-foreground')}>
                {step.label}
              </span>
            </li>
          ))}
        </ol>
        <form
          className="mt-8 grid gap-2 border-t pt-6"
          onSubmit={(event) => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get('parent-email')
            if (typeof value === 'string' && value !== '') setSentTo(value)
            setResent(true)
          }}
        >
          <label htmlFor="parent-email" className="text-sm font-semibold">E-mail rodzica</label>
          <div className="flex flex-wrap gap-2">
            <Input id="parent-email" name="parent-email" type="email" defaultValue={sentTo} className="min-w-0 flex-1" />
            <Button type="submit" variant="outline">Wyślij ponownie</Button>
          </div>
          <p role="status" className="text-[13px] text-muted-foreground">
            {resent ? 'Wysłano ponownie.' : 'Link jest ważny 7 dni. Pomyłka w adresie? Popraw go i wyślij ponownie.'}
          </p>
        </form>
      </div>
      <Link to={paths.findTutor} className="justify-self-center text-sm text-primary underline underline-offset-4">
        Przeglądaj korepetytorów
      </Link>
    </div>
  )
}
