import { useEffect, useState, type ReactNode } from 'react'
import type { User } from '@/domain/tutors'
import { useDataSource } from './dataSourceContext'
import { SessionContext } from './session'

/** Loads the DataSource's session user and offers log in, log out and reset. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const dataSource = useDataSource()
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [dataGeneration, setDataGeneration] = useState(0)

  useEffect(() => {
    let current = true
    void dataSource.getSessionUser().then((loaded) => {
      if (current) setUser(loaded)
    })
    return () => {
      current = false
    }
  }, [dataSource])

  async function logInAs(userId: string) {
    const loggedIn = await dataSource.logInAs(userId)
    setUser(loggedIn)
    return loggedIn
  }

  async function logOut() {
    await dataSource.logOut()
    setUser(null)
  }

  async function resetDemoData() {
    await dataSource.resetDemoData()
    setUser(null)
    setDataGeneration((generation) => generation + 1)
  }

  return (
    <SessionContext value={{ user, logInAs, logOut, resetDemoData, dataGeneration }}>
      {children}
    </SessionContext>
  )
}
