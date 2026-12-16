// Everything a parent can switch on or off (access control layer 1) and lock or unlock (layer 2).
// To add an item: add it here, give it a name in i18n/en.ts (items.<id>), and show it on its screen.

export type ItemGroup = 'learning' | 'games' | 'media' | 'family'

export const ITEM_IDS = [
  // Learning: the mission subjects.
  'maths',
  'english',
  'world',
  'patterns',
  // "Did you know?": a random fact about the world, science, nature, space or history.
  'facts',
  // The library: animals and places of the world with real photos.
  'animals',
  'places',
  // Khan Academy Kids: a free app of its own, opened from here (off until a parent switches it on).
  'khankids',
  // The Advent calendar with Christmas around the world and Christmas words (shown in December only).
  'advent',
  // The world map: tap a country to learn about it; a quiz to find countries and continents.
  'worldmap',
  // Reading and writing practice in German (src/practice): timed reading, letter sounds, writing rules, spelling words.
  'blitzlesen',
  'lautieren',
  'schreibregeln',
  'lernwoerter',
  // ANTON: a free learning app of its own, opened from here (off until a parent switches it on).
  'anton',
  // Our own games.
  'memory',
  'builder',
  'puzzle',
  'snake',
  'codebreaker',
  // Listening and watching.
  'radio',
  'stories',
  'videos',
  // Family.
  'calls',
] as const

export type ItemId = (typeof ITEM_IDS)[number]

export interface Item {
  id: ItemId
  group: ItemGroup
  emoji: string
  /** The screen exists in this version (otherwise the parent screen shows it as coming soon). */
  ready: boolean
  /** Youngest age the setup wizard switches it on for. */
  minAge: number
  /**
   * Starter setting from the wizard: 'unlocked' is always open once enabled (learning, calls);
   * 'locked' opens with earned time (games, videos).
   */
  starter: 'locked' | 'unlocked'
  /** Switched off until a parent switches it on (things outside this app, e.g. Khan Academy Kids). */
  offByDefault?: boolean
}

export const ITEMS: Record<ItemId, Item> = {
  maths: { id: 'maths', group: 'learning', emoji: 'abacus', ready: true, minAge: 4, starter: 'unlocked' },
  english: { id: 'english', group: 'learning', emoji: 'letters', ready: true, minAge: 4, starter: 'unlocked' },
  world: { id: 'world', group: 'learning', emoji: 'globe', ready: true, minAge: 5, starter: 'unlocked' },
  patterns: { id: 'patterns', group: 'learning', emoji: 'puzzle', ready: true, minAge: 4, starter: 'unlocked' },
  facts: { id: 'facts', group: 'learning', emoji: 'light', ready: true, minAge: 4, starter: 'unlocked' },
  animals: { id: 'animals', group: 'learning', emoji: 'paws', ready: true, minAge: 4, starter: 'unlocked' },
  advent: { id: 'advent', group: 'learning', emoji: 'calendar', ready: true, minAge: 4, starter: 'unlocked' },
  khankids: { id: 'khankids', group: 'learning', emoji: 'gradcap', ready: true, minAge: 4, starter: 'unlocked', offByDefault: true },
  places: { id: 'places', group: 'learning', emoji: 'map', ready: true, minAge: 5, starter: 'unlocked' },
  worldmap: { id: 'worldmap', group: 'learning', emoji: 'globe', ready: true, minAge: 5, starter: 'unlocked' },
  blitzlesen: { id: 'blitzlesen', group: 'learning', emoji: 'trophy', ready: true, minAge: 6, starter: 'unlocked' },
  lautieren: { id: 'lautieren', group: 'learning', emoji: 'letters', ready: true, minAge: 6, starter: 'unlocked' },
  schreibregeln: { id: 'schreibregeln', group: 'learning', emoji: 'memo', ready: true, minAge: 6, starter: 'unlocked' },
  lernwoerter: { id: 'lernwoerter', group: 'learning', emoji: 'openbook', ready: true, minAge: 6, starter: 'unlocked' },
  anton: { id: 'anton', group: 'learning', emoji: 'gradcap', ready: true, minAge: 4, starter: 'unlocked', offByDefault: true },
  memory: { id: 'memory', group: 'games', emoji: 'joystick', ready: true, minAge: 4, starter: 'locked' },
  builder: { id: 'builder', group: 'games', emoji: 'memo', ready: true, minAge: 5, starter: 'locked' },
  puzzle: { id: 'puzzle', group: 'games', emoji: 'framed', ready: true, minAge: 4, starter: 'locked' },
  snake: { id: 'snake', group: 'games', emoji: 'snake', ready: true, minAge: 6, starter: 'locked' },
  codebreaker: { id: 'codebreaker', group: 'games', emoji: 'key', ready: true, minAge: 6, starter: 'locked' },
  radio: { id: 'radio', group: 'media', emoji: 'radio', ready: true, minAge: 4, starter: 'unlocked' },
  stories: { id: 'stories', group: 'media', emoji: 'openbook', ready: true, minAge: 4, starter: 'unlocked' },
  videos: { id: 'videos', group: 'media', emoji: 'tv', ready: true, minAge: 4, starter: 'locked' },
  calls: { id: 'calls', group: 'family', emoji: 'speech', ready: true, minAge: 4, starter: 'unlocked' },
}

export const GROUPS: ItemGroup[] = ['learning', 'games', 'media', 'family']

export const itemsIn = (group: ItemGroup) => ITEM_IDS.filter((id) => ITEMS[id].group === group)

/** The subjects missions are drawn from. */
export const SUBJECTS = ['maths', 'english', 'world', 'patterns'] as const satisfies readonly ItemId[]
export type Subject = (typeof SUBJECTS)[number]
