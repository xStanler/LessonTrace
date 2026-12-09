import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { motion, type Variants } from 'motion/react'
import { BookOpenCheck, Check, Search, Video } from 'lucide-react'
import { findTutorUrl } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { enter, ease, rise } from '@/app/motion'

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

const steps = [
  {
    icon: Search,
    title: 'Znajdź korepetytora',
    text: 'Przeglądaj korepetytorów według przedmiotu, poziomu i ceny. Sprawdź opinie, certyfikaty i wolne terminy.',
  },
  {
    icon: Video,
    title: 'Ucz się na żywo',
    text: 'Lekcje odbywają się online, bezpośrednio w LessonTrace. Skup się na nauce, a nie na pisaniu.',
  },
  {
    icon: BookOpenCheck,
    title: 'Notatki i quiz od AI',
    text: 'Po lekcji dostajesz notatki z lekcji przygotowane przez AI i krótki quiz, który sprawdza, co już umiesz.',
  },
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
      <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:py-20 lg:grid-cols-[minmax(0,1fr)_360px]">
        <motion.div variants={heroGroup} initial="hidden" animate="shown">
          <motion.h1
            variants={heroItem}
            className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl"
          >
            Znajdź korepetytora i ucz się{' '}
            <Highlight delay={0.45}>bez robienia notatek</Highlight>
          </motion.h1>
          <motion.p variants={heroItem} className="mt-4 max-w-xl text-lg text-muted-foreground">
            LessonTrace łączy uczniów z korepetytorami. Lekcja odbywa się na
            żywo w aplikacji, a po niej czekają na Ciebie notatki i quiz
            przygotowane przez AI.
          </motion.p>

          <motion.form
            variants={heroItem}
            onSubmit={search}
            className="mt-8 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="grid gap-1.5 text-sm font-medium">
              Przedmiot
              <NativeSelect
                value={subjectId}
                onChange={(event) => {
                  setSubjectId(event.target.value)
                }}
                disabled={catalogue === null}
              >
                <option value="">Wszystkie przedmioty</option>
                {catalogue?.subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Poziom
              <NativeSelect
                value={levelId}
                onChange={(event) => {
                  setLevelId(event.target.value)
                }}
                disabled={catalogue === null}
              >
                <option value="">Wszystkie poziomy</option>
                {catalogue?.levels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.name}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <Button type="submit" size="lg" className="h-10 px-5">
              <Search />
              Szukaj
            </Button>
          </motion.form>
        </motion.div>

        <NotesPreview />
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16 sm:pb-20">
        <h2 className="text-2xl font-semibold tracking-tight">Jak to działa</h2>
        <ol className="mt-8 grid gap-8 border-t pt-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title}>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <step.icon className="size-4" aria-hidden />
                <span className="tabular-nums">Krok {index + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-medium">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

const formulas = [
  'Δ = b² − 4ac',
  'p = −b / 2a,  q = −Δ / 4a',
  'f(x) = a(x − p)² + q',
]

const quizOptions = ['0', '36', '−36', '9']

/**
 * What a student gets after a lesson: an excerpt of the demo's Lesson Notes
 * and the first question of its Quiz, drawn as the product shows them.
 */
function NotesPreview() {
  return (
    <motion.figure
      aria-label="Przykładowe notatki z lekcji i quiz"
      initial={{ opacity: 0, y: rise * 2 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...enter, duration: 0.5, delay: 0.2 }}
      className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">Notatki z lekcji</span>
        <span className="text-muted-foreground">Przykład</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Matematyka · Matura · Anna Kowalska
      </p>

      <p className="mt-4 text-sm leading-6">
        Powtórka funkcji kwadratowej przed maturą:{' '}
        <Highlight delay={0.9}>postać kanoniczna i wyróżnik</Highlight>, szukanie
        miejsc zerowych i dwa zadania z arkusza CKE.
      </p>

      <p className="mt-5 text-sm font-medium">Najważniejsze wzory</p>
      <ul className="mt-2 grid gap-1.5 font-mono text-sm tabular-nums">
        {formulas.map((formula) => (
          <li key={formula} className="rounded-md bg-muted px-3 py-1.5">
            {formula}
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t pt-5">
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <span className="font-medium">Quiz</span>
          <span className="text-muted-foreground tabular-nums">1 z 4</span>
        </div>
        <p className="mt-2 text-sm">Ile wynosi wyróżnik Δ dla f(x) = x² − 6x + 9?</p>
        <ul className="mt-3 grid grid-cols-4 gap-2 text-sm tabular-nums">
          {quizOptions.map((option, index) => (
            <li
              key={option}
              className={
                index === 0
                  ? 'flex items-center justify-center gap-1 rounded-md border border-primary bg-primary/10 py-1.5 font-medium'
                  : 'flex items-center justify-center rounded-md border py-1.5 text-muted-foreground'
              }
            >
              {index === 0 && (
                // The answer is checked last, once the notes above have come in.
                <motion.span
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28, delay: 1.2 }}
                  className="flex"
                >
                  <Check className="size-3.5 text-primary" aria-hidden />
                </motion.span>
              )}
              {option}
            </li>
          ))}
        </ul>
      </div>
    </motion.figure>
  )
}
