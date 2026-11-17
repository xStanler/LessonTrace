import { describe, expect, it } from 'vitest'
import { createFakeClock } from '@/data-source/clock'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { createMemoryPersistence } from '@/data-source/persistence'

/**
 * The behaviour every DataSource implementation must have. The local mock runs
 * it today; a future backend-backed implementation must pass the same suite.
 */
export function describeDataSourceContract(
  implementationName: string,
  createDataSource: DataSourceFactory,
) {
  function setUp(startIso = '2026-03-02T09:00:00.000Z') {
    const clock = createFakeClock(startIso)
    const persistence = createMemoryPersistence()
    const dataSource = createDataSource({ persistence, clock })
    return { dataSource, clock, persistence }
  }

  describe(`DataSource contract: ${implementationName}`, () => {
    describe('catalogue', () => {
      it('lists the fixed Levels in educational order', async () => {
        const { dataSource } = setUp()

        const { levels } = await dataSource.getCatalogue()

        expect(levels.map((level) => level.name)).toEqual([
          'Szkoła podstawowa',
          'Egzamin ósmoklasisty (E8)',
          'Liceum',
          'Matura',
          'Studia',
          'Olimpiada / Konkursy',
          'Inne',
        ])
      })

      it('lists the curated Subjects, including Matematyka and Angielski', async () => {
        const { dataSource } = setUp()

        const { subjects } = await dataSource.getCatalogue()

        const names = subjects.map((subject) => subject.name)
        expect(names).toContain('Matematyka')
        expect(names).toContain('Angielski')
      })

      it('gives every Subject and Level a unique id', async () => {
        const { dataSource } = setUp()

        const { subjects, levels } = await dataSource.getCatalogue()

        const subjectIds = subjects.map((subject) => subject.id)
        const levelIds = levels.map((level) => level.id)
        expect(new Set(subjectIds).size).toBe(subjectIds.length)
        expect(new Set(levelIds).size).toBe(levelIds.length)
      })
    })
  })
}
