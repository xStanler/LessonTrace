import { useEffect, useState } from 'react'
import type { Catalogue } from '@/domain/catalogue'
import { useDataSource } from './dataSourceContext'

/** The catalogue of Subjects and Levels, or null while it loads. */
export function useCatalogue(): Catalogue | null {
  const dataSource = useDataSource()
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)

  useEffect(() => {
    let current = true
    void dataSource.getCatalogue().then((loaded) => {
      if (current) setCatalogue(loaded)
    })
    return () => {
      current = false
    }
  }, [dataSource])

  return catalogue
}
