import type { PracticePart } from '@/data/types'

/** The four practice items on Learn (catalogue ids). */
export const PRACTICE_ITEMS = ['blitzlesen', 'lautieren', 'schreibregeln', 'lernwoerter'] as const
export type PracticeItem = (typeof PRACTICE_ITEMS)[number]

/** Which item each part of the "Heute" card opens. */
export const PART_ITEM: Record<PracticePart, PracticeItem> = { blitz: 'blitzlesen', sounds: 'lautieren', writing: 'schreibregeln', lern: 'lernwoerter' }
