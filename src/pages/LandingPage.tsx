import { useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { BookOpenCheck, Search, Video } from 'lucide-react'
import { findTutorUrl } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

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
      <section className="bg-gradient-to-b from-primary/10 to-background">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-20">
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            Znajdź korepetytora i ucz się bez robienia notatek
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            LessonTrace łączy uczniów z korepetytorami. Lekcja odbywa się na
            żywo w aplikacji, a po niej czekają na Ciebie notatki i quiz
            przygotowane przez AI.
          </p>

          <form
            onSubmit={search}
            className="mt-8 grid gap-4 rounded-xl border bg-card p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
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
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <h2 className="text-2xl font-semibold tracking-tight">Jak to działa</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-xl border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm text-muted-foreground">
                  Krok {index + 1}
                </span>
              </div>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
