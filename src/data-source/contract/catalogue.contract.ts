import { describe, expect, it } from 'vitest'
import type { ContractSetUp } from './harness'

export function describeCatalogueContract(setUp: ContractSetUp) {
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
}
