import type { Catalogue } from '@/domain/catalogue'

/**
 * The single seam between the UI and LessonTrace's data and business rules
 * (ADR 0001). Every operation is asynchronous so a network-backed
 * implementation can replace the local mock without touching the UI.
 * Rule violations reject with a DomainError.
 */
export interface DataSource {
  /** The curated Subjects and the fixed list of Levels. */
  getCatalogue(): Promise<Catalogue>
}
