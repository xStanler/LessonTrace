import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { formatShortDateTime } from './format'
import { feedback } from './motion'
import { motion } from 'motion/react'
import { HeaderPopover } from './HeaderPopover'
import { notificationMessages } from './notificationMessages'
import { useState } from 'react'
import { useDataSource } from './dataSourceContext'
import { loadedOrNull, useDataSourceQuery } from './useDataSourceQuery'

/** The header bell: the unread count, and the list of notifications. */
export function NotificationBell({ user }: { user: User }) {
  const dataSource = useDataSource()
  const [revision, setRevision] = useState(0)
  const notifications = loadedOrNull(
    useDataSourceQuery((ds) => ds.listNotifications(), [user.id], revision),
  )
  const reload = () => {
    setRevision((each) => each + 1)
  }
  async function markRead(notificationId: string) {
    await dataSource.markNotificationRead(notificationId)
    reload()
  }
  const unread = notifications?.filter((each) => !each.read).length ?? 0

  return (
    <HeaderPopover
      label={unread > 0 ? `Powiadomienia, nieprzeczytane: ${String(unread)}` : 'Powiadomienia'}
      triggerClassName="size-10"
      onOpen={reload}
      trigger={
        <>
          <Bell className="size-5" aria-hidden />
          {unread > 0 && (
            // Keyed by the count, so the badge fades in again whenever it changes.
            <motion.span
              key={unread}
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={feedback}
              className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[11px] leading-4 font-semibold text-primary-foreground tabular-nums ring-2 ring-card"
            >
              {unread}
            </motion.span>
          )}
        </>
      }
    >
      {() => (
        <section aria-labelledby="notifications-heading">
          <h2 id="notifications-heading" className="px-2 pt-1 pb-2 font-sans text-sm">
            Powiadomienia
          </h2>
          {notifications?.length === 0 && (
            <p className="px-2 pb-2 text-sm text-muted-foreground">Nie masz jeszcze powiadomień.</p>
          )}
          <ul className="grid max-h-96 gap-1 overflow-y-auto">
            {notifications?.map((each) => (
              <li
                key={each.id}
                className={cn('rounded-lg px-3 py-2.5 text-sm', !each.read && 'bg-secondary text-secondary-foreground')}
              >
                <p className={cn(each.read && 'text-muted-foreground')}>
                  {!each.read && <span className="sr-only">Nieprzeczytane: </span>}
                  {notificationMessages[each.type]}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <time dateTime={each.createdAt} className="text-xs text-muted-foreground">
                    {formatShortDateTime(each.createdAt)}
                  </time>
                  {!each.read && (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        void markRead(each.id)
                      }}
                    >
                      Oznacz jako przeczytane
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </HeaderPopover>
  )
}
