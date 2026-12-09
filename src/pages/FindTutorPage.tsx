import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { SearchX, Star } from 'lucide-react'
import { formatHourlyRate, formatRatingSummary, HOURLY_RATE_UNIT } from '@/app/format'
import {
  findTutorSearchParams,
  parseFindTutorParams,
  paths,
  tutorProfileUrl,
  type FindTutorFilters,
} from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import type { TutorSearchResult, TutorSort } from '@/domain/tutors'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { TutorCardsSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { enter, rise } from '@/app/motion'

const sortOptions: { value: TutorSort; label: string }[] = [
  { value: 'price-asc', label: 'Cena: od najniższej' },
  { value: 'price-desc', label: 'Cena: od najwyższej' },
  { value: 'rating-desc', label: 'Najlepiej oceniani' },
]

function formatCardPrice(result: TutorSearchResult) {
  const price = formatHourlyRate(result.hourlyRate)
  return result.hourlyRateIsFrom ? `od ${price}` : price
}

function rateFromInput(value: string): number | undefined {
  return value === '' ? undefined : Number(value)
}

export function FindTutorPage() {
  const [params, setParams] = useSearchParams()
  const filters = parseFindTutorParams(params)
  const catalogue = loadedOrNull(useDataSourceQuery((ds) => ds.getCatalogue(), []))
  const latest = loadedOrNull(useDataSourceQuery((ds) => ds.searchTutors(filters), [filters]))
  // While a changed search loads, the previous results stay on screen (dimmed),
  // so cards slide to their new places instead of flashing a skeleton.
  const [results, setResults] = useState(latest)
  if (latest !== null && latest !== results) setResults(latest)
  const searching = latest === null && results !== null

  function change(next: Partial<FindTutorFilters>) {
    setParams(findTutorSearchParams({ ...filters, ...next }), { replace: true })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Znajdź korepetytora
      </h1>

      <form
        aria-label="Filtry"
        onSubmit={(event) => {
          event.preventDefault()
        }}
        className="mt-6 grid grid-cols-2 gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm lg:grid-cols-[1fr_1fr_8rem_8rem_1fr] lg:items-end"
      >
        <label className="col-span-2 grid gap-1.5 text-sm font-medium lg:col-span-1">
          Przedmiot
          <NativeSelect
            value={filters.subjectId ?? ''}
            onChange={(event) => {
              change({ subjectId: event.target.value || undefined })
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
        <label className="col-span-2 grid gap-1.5 text-sm font-medium lg:col-span-1">
          Poziom
          <NativeSelect
            value={filters.levelId ?? ''}
            onChange={(event) => {
              change({ levelId: event.target.value || undefined })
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
        <label className="grid gap-1.5 text-sm font-medium">
          {`Cena od (${HOURLY_RATE_UNIT})`}
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={10}
            placeholder="0"
            className="h-10"
            value={filters.minHourlyRate ?? ''}
            onChange={(event) => {
              change({ minHourlyRate: rateFromInput(event.target.value) })
            }}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {`Cena do (${HOURLY_RATE_UNIT})`}
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={10}
            placeholder="bez limitu"
            className="h-10"
            value={filters.maxHourlyRate ?? ''}
            onChange={(event) => {
              change({ maxHourlyRate: rateFromInput(event.target.value) })
            }}
          />
        </label>
        <label className="col-span-2 grid gap-1.5 text-sm font-medium lg:col-span-1">
          Sortuj
          <NativeSelect
            value={filters.sort}
            onChange={(event) => {
              change({ sort: event.target.value as TutorSort })
            }}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </label>
      </form>

      <section
        aria-live="polite"
        aria-busy={searching}
        className={`mt-6 transition-opacity duration-200 ${searching ? 'opacity-60' : ''}`}
      >
        {results === null ? (
          <TutorCardsSkeleton />
        ) : results.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Znaleziono: {results.length}
            </p>
            <ul
              aria-label="Wyniki wyszukiwania"
              className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {results.map((result, index) => (
                <TutorCard key={result.tutorId} result={result} index={index} />
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

/**
 * One search result. Cards fade in with a small stagger, and slide to their
 * new place (motion.dev layout animation) when filters or sorting reorder them.
 */
function TutorCard({ result, index }: { result: TutorSearchResult; index: number }) {
  const headingId = `tutor-card-${result.tutorId}`
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: rise }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...enter, delay: Math.min(index, 8) * 0.03 }}
      aria-labelledby={headingId}
      className="flex flex-col rounded-xl border bg-card p-4 text-card-foreground shadow-sm"
    >
      <div className="flex items-center gap-4">
        <img
          src={result.photoUrl}
          alt={`Zdjęcie: ${result.name}`}
          className="size-16 shrink-0 rounded-full object-cover"
        />
        <div className="min-w-0">
          <h2 id={headingId} className="truncate text-lg font-semibold">
            {result.name}
          </h2>
          <p className="font-medium tabular-nums">{formatCardPrice(result)}</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            {result.rating !== null && (
              <Star
                className="size-3.5 fill-amber-400 text-amber-400 dark:fill-amber-300 dark:text-amber-300"
                aria-hidden
              />
            )}
            <span>{formatRatingSummary(result.rating, result.reviewCount)}</span>
          </p>
        </div>
      </div>
      <ul aria-label="Przedmioty" className="mt-4 flex flex-wrap gap-1.5">
        {result.subjects.map((subject) => (
          <li
            key={subject.id}
            className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground"
          >
            {subject.name}
          </li>
        ))}
      </ul>
      <Link
        to={tutorProfileUrl(result.tutorId)}
        className={buttonVariants({ variant: 'outline', className: 'mt-4 h-9 w-full' })}
      >
        Zobacz profil<span className="sr-only">: {result.name}</span>
      </Link>
    </motion.li>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed px-6 py-12 text-center">
      <SearchX className="size-10 text-muted-foreground" aria-hidden />
      <h2 className="mt-4 text-lg font-semibold">Nie znaleźliśmy korepetytorów</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Żaden korepetytor nie pasuje do wybranych filtrów. Spróbuj innego
        poziomu, szerszego zakresu cen albo wszystkich przedmiotów.
      </p>
      <Link
        to={paths.findTutor}
        className={buttonVariants({ variant: 'outline', className: 'mt-6 h-9' })}
      >
        Wyczyść filtry
      </Link>
    </div>
  )
}
