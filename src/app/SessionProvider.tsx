import { useEffect, useState, type ReactNode } from 'react'
import type { LogInInput, SignUpInput } from '@/domain/accounts'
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

  async function logIn(input: LogInInput) {
    const loggedIn = await dataSource.logIn(input)
    setUser(loggedIn)
    return loggedIn
  }

  async function logInAs(userId: string) {
    const loggedIn = await dataSource.logInAs(userId)
    setUser(loggedIn)
    return loggedIn
  }

  async function logOut() {
    await dataSource.logOut()
    setUser(null)
  }

  async function signUp(input: SignUpInput) {
    const created = await dataSource.signUp(input)
    setUser(created)
    return created
  }

  async function refreshUser() {
    setUser(await dataSource.getSessionUser())
  }

  async function resetDemoData() {
    await dataSource.resetDemoData()
    setUser(null)
    setDataGeneration((generation) => generation + 1)
  }

  return (
    <SessionContext
      value={{ user, logIn, logInAs, logOut, signUp, refreshUser, resetDemoData, dataGeneration }}
    >
      {children}
    </SessionContext>
  )
}
