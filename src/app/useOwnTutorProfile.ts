import { useEffect, useState } from 'react'
import type { ProfileCompleteness } from '@/domain/profileCompleteness'
import type { OwnTutorProfile } from '@/domain/tutorProfileManagement'
import { useDataSource } from './dataSourceContext'

export interface OwnTutorProfileState {
  profile: OwnTutorProfile
  completeness: ProfileCompleteness
}

/**
 * The session tutor's editable profile and its completeness, or null while
 * loading. Call `reload` after every change.
 */
export function useOwnTutorProfile(tutorId: string) {
  const dataSource = useDataSource()
  const [state, setState] = useState<OwnTutorProfileState | null>(null)
  const [generation, setGeneration] = useState(0)

  useEffect(() => {
    let current = true
    void Promise.all([dataSource.getOwnTutorProfile(), dataSource.getProfileCompleteness()]).then(
      ([profile, completeness]) => {
        if (current) setState({ profile, completeness })
      },
    )
    return () => {
      current = false
    }
  }, [dataSource, tutorId, generation])

  return {
    state,
    reload: () => {
      setGeneration((each) => each + 1)
    },
  }
}
