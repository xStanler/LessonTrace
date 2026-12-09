import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Search, SlidersHorizontal, Star } from 'lucide-react'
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

  const summary = [
    catalogue?.subjects.find((each) => each.id === filters.subjectId)?.name,
    catalogue?.levels.find((each) => each.id === filters.levelId)?.name,
    priceSummary(filters),
  ].filter(Boolean)

  return (
    <div className="mx-auto max-w-304 px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[40px]">
            Znajdź korepetytora
          </h1>
          <p className="text-muted-foreground">
            {summary.length > 0 ? summary.join(' · ') : 'Wszystkie przedmioty i poziomy'}
          </p>
        </div>
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          Sortuj
          <NativeSelect
            value={filters.sort}
            onChange={(event) => {
              change({ sort: event.target.value as TutorSort })
            }}
            className="w-52 font-medium text-foreground"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <form
          aria-label="Filtry"
          onSubmit={(event) => {
            event.preventDefault()
          }}
          className="grid gap-5 rounded-2xl border bg-card p-5 text-card-foreground lg:sticky lg:top-6"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-heading text-lg font-semibold">
              <SlidersHorizontal className="size-4.5" aria-hidden />
              Filtry
            </p>
            <Link to={paths.findTutor} className="text-sm text-primary underline underline-offset-4">
              Wyczyść
            </Link>
          </div>
          <label className="grid gap-2 text-sm font-semibold">
            Przedmiot
            <NativeSelect
              value={filters.subjectId ?? ''}
              onChange={(event) => {
                change({ subjectId: event.target.value || undefined })
              }}
              disabled={catalogue === null}
              className="font-normal"
            >
              <option value="">Wszystkie przedmioty</option>
              {catalogue?.subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Poziom
            <NativeSelect
              value={filters.levelId ?? ''}
              onChange={(event) => {
                change({ levelId: event.target.value || undefined })
              }}
              disabled={catalogue === null}
              className="font-normal"
            >
              <option value="">Wszystkie poziomy</option>
              {catalogue?.levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </NativeSelect>
          </label>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">Cena za godzinę</legend>
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <label className="grid gap-1.5 text-xs text-muted-foreground">
                {`Cena od (${HOURLY_RATE_UNIT})`}
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={10}
                  placeholder="0"
                  value={filters.minHourlyRate ?? ''}
                  onChange={(event) => {
                    change({ minHourlyRate: rateFromInput(event.target.value) })
                  }}
                />
              </label>
              <span aria-hidden className="pb-3 text-muted-foreground">–</span>
              <label className="grid gap-1.5 text-xs text-muted-foreground">
                {`Cena do (${HOURLY_RATE_UNIT})`}
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={10}
                  placeholder="bez limitu"
                  value={filters.maxHourlyRate ?? ''}
                  onChange={(event) => {
                    change({ maxHourlyRate: rateFromInput(event.target.value) })
                  }}
                />
              </label>
            </div>
          </fieldset>
        </form>

        <section
          aria-live="polite"
          aria-busy={searching}
          className={`transition-opacity duration-200 ${searching ? 'opacity-60' : ''}`}
        >
          {results === null ? (
            <TutorCardsSkeleton />
          ) : results.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <p className="text-[15px]">
                <span className="font-semibold">Znaleziono: {results.length}</span>
              </p>
              <ul
                aria-label="Wyniki wyszukiwania"
                className="mt-3 grid gap-4 md:grid-cols-2"
              >
                {results.map((result, index) => (
                  <TutorCard key={result.tutorId} result={result} index={index} />
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

/** "60–180 zł/h", "od 60 zł/h" or "do 180 zł/h" for the chosen price range. */
function priceSummary(filters: FindTutorFilters) {
  const { minHourlyRate: min, maxHourlyRate: max } = filters
  if (min !== undefined && max !== undefined) return `${String(min)}–${formatHourlyRate(max)}`
  if (min !== undefined) return `od ${formatHourlyRate(min)}`
  if (max !== undefined) return `do ${formatHourlyRate(max)}`
  return undefined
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
      className="group flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground transition-shadow hover:shadow-card"
    >
      <div className="flex items-center gap-4">
        <img
          src={result.photoUrl}
          alt={`Zdjęcie: ${result.name}`}
          className="size-14 shrink-0 rounded-full object-cover"
        />
        <div className="min-w-0">
          <h2 id={headingId} className="truncate text-xl">
            {result.name}
          </h2>
          <ul aria-label="Przedmioty" className="flex flex-wrap gap-x-1.5 text-[15px] text-muted-foreground">
            {result.subjects.map((subject, position) => (
              <li key={subject.id}>
                {position > 0 && <span aria-hidden>· </span>}
                {subject.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4 text-sm">
        <p className="flex items-center gap-1.5 text-muted-foreground">
          {result.rating !== null && (
            <Star className="size-4 fill-warning text-warning" aria-hidden />
          )}
          <span>{formatRatingSummary(result.rating, result.reviewCount)}</span>
        </p>
        <p className="font-heading text-lg font-semibold tabular-nums">{formatCardPrice(result)}</p>
      </div>
      <Link
        to={tutorProfileUrl(result.tutorId)}
        className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
      >
        Zobacz profil<span className="sr-only">: {result.name}</span>
      </Link>
    </motion.li>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Search className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl">Nie znaleźliśmy korepetytorów</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Żaden korepetytor nie pasuje do wybranych filtrów. Spróbuj innego
        poziomu, szerszego zakresu cen albo wszystkich przedmiotów.
      </p>
      <Link
        to={paths.findTutor}
        className={buttonVariants({ variant: 'outline', className: 'mt-6' })}
      >
        Wyczyść filtry
      </Link>
    </div>
  )
}
