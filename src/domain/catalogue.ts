/** A field taught on the platform, from a fixed curated list. */
export interface Subject {
  id: string
  name: string
}

/** The educational stage a lesson targets, from a fixed list. */
export interface Level {
  id: string
  name: string
}

export interface Catalogue {
  subjects: Subject[]
  levels: Level[]
}
