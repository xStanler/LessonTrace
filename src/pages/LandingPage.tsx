import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { RevealSection } from '@/components/Reveal'
import { motion, type Variants } from 'motion/react'
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarX,
  Check,
  ChevronDown,
  Clock,
  Highlighter,
  LineChart,
  Lock,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react'
import { findTutorUrl, paths } from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { enter, ease, rise } from '@/app/motion'
import { cn } from '@/lib/utils'

/** The hero's one entrance: headline, text and search fade and rise in turn. */
const heroGroup: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.07 } } }
const heroItem: Variants = {
  hidden: { opacity: 0, y: rise },
  shown: { opacity: 1, y: 0, transition: enter },
}

/**
 * The highlighter signature: the band sweeps in behind the phrase from left
 * to right, the way a student would mark it.
 */
function Highlight({ delay, children }: { delay: number; children: string }) {
  return (
    <motion.span
      className="highlight"
      initial={{ backgroundSize: '0% 100%' }}
      animate={{ backgroundSize: '100% 100%' }}
      transition={{ duration: 0.6, ease, delay }}
    >
      {children}
    </motion.span>
  )
}

/** Searches people run most, as one-tap shortcuts under the search box. */
const popularSearches = [
  { subjectId: 'matematyka', levelId: 'matura', label: 'Matematyka · Matura' },
  { subjectId: 'angielski', levelId: 'liceum', label: 'Angielski · Liceum' },
  { subjectId: 'chemia', levelId: 'e8', label: 'Chemia · E8' },
]

const steps = [
  {
    title: 'Znajdź korepetytora',
    text: 'Filtruj po przedmiocie, poziomie i cenie. Zobacz opinie po odbytych lekcjach, certyfikaty i wolne terminy, a potem wyślij prośbę o lekcję.',
  },
  {
    title: 'Ucz się na żywo',
    text: 'Lekcja 1:1 w pokoju LessonTrace: wideo, udostępnianie ekranu, bez instalowania czegokolwiek. Za Twoją zgodą lekcja jest nagrywana.',
  },
  {
    title: 'Dostań notatki i quiz',
    text: 'Po lekcji czekają notatki: tematy, wyjaśnienia, wzory i zadanie domowe. Krótki quiz pokaże, co już umiesz.',
  },
]

const notesFeatures = [
  ['Kluczowe tematy i wyjaśnienia', 'w kolejności, w jakiej padły na lekcji.'],
  ['Wzory i przykłady', 'czytelnie zapisane, gotowe do powtórki.'],
  ['Zadanie domowe', 'nic nie zginie w wiadomościach.'],
  ['Wynik quizu dla korepetytora', 'wiadomo, od czego zacząć następną lekcję.'],
] as const

const trust = [
  {
    icon: ShieldCheck,
    title: 'Zweryfikowani korepetytorzy',
    text: 'Sprawdzamy tożsamość i certyfikaty. Odznakę widać na profilu i w wynikach wyszukiwania.',
  },
  {
    icon: Star,
    title: 'Prawdziwe opinie',
    text: 'Opinię wystawi tylko uczeń po odbytej lekcji, jedną na korepetytora, z możliwością edycji.',
  },
  {
    icon: CalendarX,
    title: 'Jawne późne odwołania',
    text: 'Odwołanie lekcji przez korepetytora na mniej niż 2 dni przed startem widać publicznie na profilu.',
  },
  {
    icon: Lock,
    title: 'Nagrywanie tylko za zgodą',
    text: 'Bez zgody lekcja odbywa się normalnie, po prostu bez notatek i quizu. Cena się nie zmienia.',
  },
]

const quizResult = [
  { question: 'Postać kanoniczna funkcji', answer: 'a(x − p)² + q', correct: true },
  { question: 'Wierzchołek paraboli', answer: '(3, 1)', correct: true },
  { question: 'Oś symetrii wykresu', answer: 'x = −3 → x = 3', correct: false },
  { question: 'Zbiór wartości funkcji', answer: '[1, ∞)', correct: true },
]

export function LandingPage() {
  const catalogue = loadedOrNull(useDataSourceQuery((ds) => ds.getCatalogue(), []))
  const navigate = useNavigate()
  const [subjectId, setSubjectId] = useState('')
  const [levelId, setLevelId] = useState('')

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void navigate(findTutorUrl({ subjectId, levelId }))
  }

  return (
    <>
      {/* Hero: the promise on the left, what a lesson leaves behind on the right. */}
      <section className="mx-auto grid max-w-304 items-center gap-12 px-4 pt-10 pb-14 sm:px-8 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
        <motion.div variants={heroGroup} initial="hidden" animate="shown" className="grid gap-6">
          <motion.h1
            variants={heroItem}
            className="text-[44px] leading-none tracking-[-0.03em] sm:text-[60px] xl:text-[68px]"
          >
            Lekcja się kończy.
            <br />
            <Highlight delay={0.45}>Wiedza zostaje.</Highlight>
          </motion.h1>
          <motion.p variants={heroItem} className="max-w-xl text-lg text-muted-foreground sm:text-xl">
            Znajdź sprawdzonego korepetytora, ucz się na żywo w pokoju lekcji LessonTrace, a po
            zajęciach dostań notatki z lekcji i krótki quiz, przygotowane automatycznie.
          </motion.p>

          <motion.form
            variants={heroItem}
            role="search"
            aria-label="Znajdź korepetytora"
            onSubmit={search}
            className="flex flex-wrap gap-2 rounded-[18px] border bg-card p-2.5 shadow-card"
          >
            <HeroSelect
              label="Przedmiot"
              value={subjectId}
              onChange={setSubjectId}
              disabled={catalogue === null}
              placeholder="Wszystkie przedmioty"
              options={catalogue?.subjects ?? []}
            />
            <HeroSelect
              label="Poziom"
              value={levelId}
              onChange={setLevelId}
              disabled={catalogue === null}
              placeholder="Wszystkie poziomy"
              options={catalogue?.levels ?? []}
              divided
            />
            <button
              type="submit"
              className="flex min-h-14 flex-[1_1_200px] items-center justify-center gap-2 rounded-xl bg-primary text-base font-semibold text-primary-foreground transition-colors outline-none hover:bg-[color-mix(in_srgb,var(--primary),var(--foreground)_14%)] focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]"
            >
              <Search className="size-4.5" aria-hidden />
              Szukaj korepetytora
            </button>
          </motion.form>

          <motion.div variants={heroItem} className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Popularne:</span>
              {popularSearches.map((each) => (
                <Link
                  key={each.label}
                  to={findTutorUrl({ subjectId: each.subjectId, levelId: each.levelId })}
                  className="flex h-9 items-center rounded-full border bg-card px-3 transition-colors hover:bg-muted"
                >
                  {each.label}
                </Link>
              ))}
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="size-4" aria-hidden />
              Dla uczniów i rodziców zawsze bezpłatnie
            </p>
          </motion.div>
        </motion.div>

        <NotesPreview />
      </section>

      {/* How it works */}
      <RevealSection id="jak-to-dziala" className="scroll-mt-8 border-t bg-card">
        <div className="mx-auto max-w-304 px-4 py-16 sm:px-8 sm:py-24">
          <SectionIntro eyebrow="Jak to działa" title="Trzy kroki od pytania do zrozumienia" />
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => {
              const isAi = index === steps.length - 1
              return (
                <li
                  key={step.title}
                  className={cn(
                    'grid content-start gap-3 rounded-2xl border p-6',
                    isAi ? 'border-ai/60 bg-ai-soft' : 'bg-background',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-9 items-center justify-center rounded-lg font-heading text-base font-semibold',
                      isAi ? 'bg-ai text-ai-foreground' : 'bg-primary text-primary-foreground',
                    )}
                  >
                    {isAi ? <Highlighter className="size-4.5" /> : index + 1}
                  </span>
                  <h3 className="mt-2 text-xl">{step.title}</h3>
                  <p className={cn('text-[15px]', isAi ? 'text-foreground' : 'text-muted-foreground')}>
                    {step.text}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </RevealSection>

      {/* AI notes and quiz */}
      <RevealSection className="border-t">
        <div className="mx-auto grid max-w-304 items-center gap-12 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-14">
          <div className="grid gap-5">
            <AiBadge>Notatki AI i quiz</AiBadge>
            <h2 className="text-[32px] leading-[1.1] tracking-[-0.02em] text-balance sm:text-[40px]">
              Notatki, które piszą się same. Quiz, który mówi prawdę.
            </h2>
            <p className="text-muted-foreground">
              Nie musisz notować w trakcie, skup się na rozmowie. Po lekcji obie strony dostają te
              same notatki, a uczeń krótki quiz.
            </p>
            <ul className="grid gap-3 text-[15px]">
              {notesFeatures.map(([title, text]) => (
                <li key={title} className="flex gap-3">
                  <Check className="mt-0.5 size-4.5 shrink-0 text-success" aria-hidden />
                  <span>
                    <span className="font-semibold">{title}</span>
                    <span className="text-muted-foreground"> — {text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <QuizResultPreview />
        </div>
      </RevealSection>

      {/* Trust */}
      <RevealSection className="border-t bg-card">
        <div className="mx-auto max-w-304 px-4 py-16 sm:px-8 sm:py-24">
          <SectionIntro title="Zaufanie, które da się sprawdzić" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trust.map((item) => (
              <li key={item.title} className="grid content-start gap-3 rounded-2xl border bg-background p-6">
                <item.icon className="size-5 text-primary" aria-hidden />
                <h3 className="mt-1 font-sans text-base font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </RevealSection>

      {/* For tutors */}
      <RevealSection id="dla-korepetytorow" className="scroll-mt-8 border-t">
        <div className="mx-auto max-w-304 px-4 py-16 sm:px-8 sm:py-24">
          <div className="grid items-center gap-10 rounded-[28px] bg-primary p-8 text-primary-foreground sm:p-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="grid gap-5">
              <p className="text-sm font-semibold opacity-85">Dla korepetytorów</p>
              <h2 className="text-[32px] leading-[1.1] tracking-[-0.02em] text-balance sm:text-[40px]">
                Uczysz? Niech notatki zrobią się same.
              </h2>
              <p className="opacity-90">
                Profil, miejsce w wyszukiwarce i narzędzia do rezerwacji masz za darmo. W planie Pro
                dostajesz nagrane lekcje z notatkami AI, quizy z wynikami uczniów, wyższą pozycję w
                wyszukiwarce i odznakę weryfikacji.
              </p>
              <div className="mt-1 flex flex-wrap gap-3">
                <Link
                  to={paths.signUp}
                  className={cn(buttonVariants(), 'bg-card text-primary hover:bg-card/90')}
                >
                  Załóż profil korepetytora
                  <ArrowRight data-icon="inline-end" aria-hidden />
                </Link>
                <Link
                  to={paths.pricing}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'border-primary-foreground/50 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground',
                  )}
                >
                  Zobacz cennik
                </Link>
              </div>
            </div>
            <ul className="grid gap-3 text-[15px] font-medium">
              {[
                { icon: CalendarClock, text: 'Prośby, kontrpropozycje i cykle w jednym miejscu' },
                { icon: LineChart, text: 'Wyniki quizów każdego ucznia' },
                { icon: Clock, text: 'Prośby wygasają po 48 h, nic nie wisi' },
              ].map((item) => (
                <li
                  key={item.text}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-primary-foreground/30 px-4 py-3"
                >
                  <item.icon className="size-4.5 shrink-0" aria-hidden />
                  {item.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </RevealSection>

      {/* For parents */}
      <RevealSection id="dla-rodzicow" className="scroll-mt-8">
        <div className="mx-auto grid max-w-304 items-center gap-12 px-4 pb-16 sm:px-8 sm:pb-24 lg:grid-cols-2 lg:gap-14">
          <ParentPreview />
          <div className="grid gap-5">
            <p className="text-sm font-semibold text-primary">Dla rodziców</p>
            <h2 className="text-[32px] leading-[1.1] tracking-[-0.02em] text-balance sm:text-[40px]">
              Wiesz, jak idzie nauka, bez dopytywania
            </h2>
            <p className="text-muted-foreground">
              Połącz konto z kontem dziecka i zobacz nadchodzące lekcje, korepetytorów i wyniki
              quizów. Dla uczniów poniżej 16 lat to Ty potwierdzasz zgodę na nagrywanie, jednym
              kliknięciem w e-mailu.
            </p>
            <Link
              to={paths.parentView}
              className={cn(buttonVariants({ variant: 'secondary' }), 'justify-self-start')}
            >
              Załóż konto rodzica
              <ArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </div>
        </div>
      </RevealSection>
    </>
  )
}

function SectionIntro({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="grid max-w-2xl gap-3">
      {eyebrow && <p className="text-sm font-semibold text-primary">{eyebrow}</p>}
      <h2 className="text-[32px] leading-[1.1] tracking-[-0.02em] text-balance sm:text-[40px]">{title}</h2>
    </div>
  )
}

/** The mark on everything the AI made: the highlighter colour, a highlighter icon. */
export function AiBadge({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 justify-self-start rounded-full bg-ai pr-2.5 pl-2 text-xs font-semibold whitespace-nowrap text-ai-foreground',
        className,
      )}
    >
      <Highlighter className="size-3.5" aria-hidden />
      {children}
    </span>
  )
}

function HeroSelect({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  options,
  divided,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  placeholder: string
  options: { id: string; name: string }[]
  divided?: boolean
}) {
  return (
    <label
      className={cn(
        'relative flex flex-[1_1_170px] flex-col gap-0.5 rounded-xl px-3 py-1.5 focus-within:bg-muted',
        divided && 'sm:border-l sm:rounded-l-none',
      )}
    >
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
        disabled={disabled}
        className="min-h-8 w-full appearance-none bg-transparent pr-7 text-base font-semibold outline-none disabled:opacity-50"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 bottom-3.5 size-4 text-muted-foreground"
        aria-hidden
      />
    </label>
  )
}

const topics = ['Wierzchołek paraboli', 'Postać kanoniczna', 'Przesunięcie wykresu']

/**
 * What a student gets after a lesson: the demo's Lesson Notes, and a Quiz
 * question laid over their corner, as the product shows them.
 */
function NotesPreview() {
  return (
    <motion.figure
      aria-label="Przykład notatek i quizu"
      initial={{ opacity: 0, y: rise * 2 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...enter, duration: 0.5, delay: 0.2 }}
      className="grid"
    >
      <article className="grid gap-4 rounded-[22px] border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AiBadge>Notatki z lekcji</AiBadge>
          <span className="text-[13px] text-muted-foreground tabular-nums">wt, 8 grudnia · 17:00–18:00</span>
        </div>
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-[15px] font-semibold text-secondary-foreground"
          >
            AK
          </span>
          <div>
            <p className="font-heading text-lg font-semibold">Funkcja kwadratowa — postać kanoniczna</p>
            <p className="text-sm text-muted-foreground">Matematyka · Matura · z Anną Kowalską</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {topics.map((topic) => (
            <li key={topic} className="rounded-lg bg-muted px-2.5 py-1 text-[13px]">
              {topic}
            </li>
          ))}
        </ul>
        <div className="grid gap-1 rounded-xl bg-ai-soft px-4 py-3 font-mono text-[15px]">
          <span>f(x) = a(x − p)² + q</span>
          <span className="text-ai-text">p = −b / 2a, q = −Δ / 4a</span>
        </div>
        <p className="flex items-start gap-2.5 text-sm">
          <BookOpen className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold">Zadanie domowe:</span> zad. 4–7, str. 112 — sprowadź do
            postaci kanonicznej.
          </span>
        </p>
      </article>

      <motion.article
        initial={{ opacity: 0, y: rise * 2 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...enter, duration: 0.5, delay: 0.7 }}
        className="-mt-7 mr-0 grid w-[min(340px,92%)] gap-3 justify-self-end rounded-[20px] border bg-card p-5 shadow-dialog sm:mr-6"
      >
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Quiz · pytanie 2 z 5</span>
          <span className="rounded-full bg-ai-soft px-2 text-xs font-semibold text-ai-text tabular-nums">4/5</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-ai"
            initial={{ width: '0%' }}
            animate={{ width: '40%' }}
            transition={{ duration: 0.6, ease, delay: 1.1 }}
          />
        </div>
        <p className="text-sm">
          Wierzchołek paraboli <span className="font-mono">f(x) = 2(x − 3)² + 1</span> to:
        </p>
        <div className="grid gap-2 font-mono text-sm">
          <span className="flex h-10 items-center rounded-lg border px-3">(−3, 1)</span>
          <span className="flex h-10 items-center justify-between rounded-lg border-2 border-success bg-success-soft px-3">
            (3, 1)
            <Check className="size-4 text-success" aria-hidden />
          </span>
        </div>
      </motion.article>
    </motion.figure>
  )
}

/** The tutor's side of the same lesson: how the student did on each question. */
function QuizResultPreview() {
  return (
    <figure aria-label="Przykładowy wynik quizu" className="overflow-hidden rounded-[20px] border bg-card shadow-card">
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft font-heading text-sm font-semibold text-success"
        >
          MZ
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Wynik quizu · Michał Zieliński</p>
          <p className="text-xs text-muted-foreground">Funkcja kwadratowa · 8 grudnia</p>
        </div>
        <p className="font-heading text-2xl font-semibold tabular-nums">
          4<span className="text-base text-muted-foreground"> / 5</span>
        </p>
      </div>
      <ul>
        {quizResult.map((row) => (
          <li
            key={row.question}
            className={cn(
              'flex items-center gap-3 border-b px-5 py-3.5 text-sm last:border-b-0',
              !row.correct && 'bg-destructive-soft',
            )}
          >
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full',
                row.correct ? 'bg-success-soft text-success' : 'bg-card text-destructive',
              )}
            >
              {row.correct ? <Check className="size-3.5" aria-label="Dobrze" /> : <X className="size-3.5" aria-label="Źle" />}
            </span>
            <span className="flex-1">{row.question}</span>
            <span className={cn('font-mono text-[13px]', row.correct ? 'text-muted-foreground' : 'text-destructive')}>
              {row.answer}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

/** Quiz scores of the last five lessons, the latest two in the highlighter colour. */
const parentScores = [
  { label: '17 lis', score: 2 },
  { label: '24 lis', score: 3 },
  { label: '1 gru', score: 3 },
  { label: '4 gru', score: 4 },
  { label: '8 gru', score: 5 },
]

function ParentPreview() {
  return (
    <figure aria-label="Przykładowy widok rodzica" className="grid gap-5 rounded-[20px] border bg-card p-6 shadow-card">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 items-center justify-center rounded-full bg-[#F6DDF0] font-heading text-sm font-semibold text-[#6B1F5C] dark:bg-[#3A1C33] dark:text-[#F2C4E6]"
        >
          ZW
        </span>
        <div>
          <p className="font-semibold">Zuzia · 8 klasa</p>
          <p className="text-xs text-muted-foreground">Egzamin ósmoklasisty</p>
        </div>
      </div>
      <div className="flex h-40 items-end gap-3 border-b pb-px">
        {parentScores.map((each, index) => (
          <div key={each.label} className="flex h-full flex-1 flex-col justify-end">
            <motion.div
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, ease, delay: index * 0.06 }}
              style={{ height: `${String(each.score * 20)}%`, transformOrigin: 'bottom' }}
              className={cn('rounded-t-md', index >= 3 ? 'bg-ai' : 'bg-muted')}
              title={`${each.label}: ${String(each.score)}/5`}
            />
          </div>
        ))}
      </div>
      <figcaption className="text-sm text-muted-foreground">
        Wyniki quizów z matematyki, ostatnie 5 lekcji
      </figcaption>
    </figure>
  )
}
