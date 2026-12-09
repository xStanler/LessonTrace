import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'

/** A user's photo as a circle, or their initial when they have none. */
export function UserAvatar({
  user,
  className,
}: {
  user: Pick<User, 'name' | 'photoUrl'>
  className?: string
}) {
  return user.photoUrl ? (
    <img
      src={user.photoUrl}
      alt=""
      className={cn('size-10 shrink-0 rounded-full object-cover', className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-[15px] font-semibold text-secondary-foreground',
        className,
      )}
    >
      {user.name.charAt(0)}
    </span>
  )
}
