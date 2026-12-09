import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { enter, rise } from '@/app/motion'
import { cn } from '@/lib/utils'

/** A placeholder block with a soft shimmer, shaped like the content it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('skeleton block rounded-md', className)} />
}

/**
 * A group of skeletons announced once to screen readers as loading, since
 * the placeholder blocks themselves are hidden from them.
 */
export function Loading({
  label = 'Wczytujemy…',
  className,
  children,
}: {
  label?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

/** Fades loaded content in where its skeleton was. */
export function FadeIn({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: rise }}
      animate={{ opacity: 1, y: 0 }}
      transition={enter}
    >
      {children}
    </motion.div>
  )
}

/** Search results while they load: tutor cards with photo, name, price, rating and subjects. */
export function TutorCardsSkeleton() {
  return (
    <Loading label="Szukamy korepetytorów…">
      <Skeleton className="h-5 w-28" />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 shrink-0 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
            <div className="mt-4 flex gap-1.5">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-8 w-full" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

/** A dashboard list while it loads: rows shaped like lesson and request cards. */
export function ListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <Loading className="mt-1 grid gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="grid gap-2 rounded-2xl border bg-card p-5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3.5 w-2/5" />
          <Skeleton className="mt-1 h-7 w-32" />
        </div>
      ))}
    </Loading>
  )
}

/** The Tutor Profile while it loads: header, bio, calendar and the offer column. */
export function TutorProfileSkeleton() {
  return (
    <Loading label="Wczytujemy profil…" className="mt-8">
      <div className="flex items-center gap-6">
        <Skeleton className="size-28 shrink-0 rounded-full" />
        <div className="grid flex-1 gap-3">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="mt-6 h-6 w-32" />
          <WeekSkeleton />
        </div>
        <div className="grid content-start gap-3">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    </Loading>
  )
}

/** Seven day columns of the availability calendar. */
export function WeekSkeleton() {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7 lg:gap-2">
      {Array.from({ length: 7 }, (_, index) => (
        <div key={index} className="grid gap-2">
          <Skeleton className="mx-auto h-4 w-12" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      ))}
    </div>
  )
}

/** A reading page (Lesson Notes, Quiz, lesson room) while it loads. */
export function PageSkeleton() {
  return (
    <Loading className="mt-6 grid max-w-3xl gap-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="mt-6 h-5 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </Loading>
  )
}
