import { Link } from 'react-router'
import { formatDate } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import { Stars } from '@/components/Stars'
import type { User } from '@/domain/tutors'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

/**
 * The student's own Reviews, read-only. Each links to the Tutor Profile,
 * where the Review is written and edited.
 */
export function OwnReviewList({ user }: { user: User }) {
  const reviews = loadedOrNull(useDataSourceQuery((ds) => ds.listOwnReviews(), [user.id]))
  if (reviews === null) return <ListSkeleton />
  if (reviews.length === 0) {
    return (
      <p>
        Nie masz jeszcze opinii. Opinię wystawisz na profilu korepetytora po zakończonej lekcji.
      </p>
    )
  }

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {reviews.map((review) => (
        <li key={review.id} aria-label={`Opinia o: ${review.tutorName}`} className="rounded-lg border bg-background p-3 text-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={tutorProfileUrl(review.tutorId)}
              className="font-medium underline-offset-4 hover:underline"
            >
              {review.tutorName}
            </Link>
            <Stars stars={review.stars} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(review.updatedAt)}</p>
          {review.text !== null && <p className="mt-2 text-sm">{review.text}</p>}
        </li>
      ))}
    </motion.ul>
  )
}
