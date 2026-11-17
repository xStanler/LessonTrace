/** What a Tutor Profile needs before the tutor appears in search. */
export type ProfileItem = 'photo' | 'bio' | 'offering' | 'availability'

export interface ProfileCompleteness {
  /** The items still missing, in checklist order; empty when complete. */
  missing: ProfileItem[]
}
