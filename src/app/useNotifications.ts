import { useEffect, useState } from 'react'
import type { Notification } from '@/domain/notifications'
import { useDataSource } from './dataSourceContext'

/**
 * The session user's notifications (null while loading), re-read whenever
 * `userId` changes or `reload` is called.
 */
export function useNotifications(userId: string) {
  const dataSource = useDataSource()
  const [notifications, setNotifications] = useState<Notification[] | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let current = true
    void dataSource.listNotifications().then((loaded) => {
      if (current) setNotifications(loaded)
    })
    return () => {
      current = false
    }
  }, [dataSource, userId, version])

  function reload() {
    setVersion((each) => each + 1)
  }

  async function markRead(notificationId: string) {
    await dataSource.markNotificationRead(notificationId)
    reload()
  }

  return { notifications, reload, markRead }
}
