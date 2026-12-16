import type { ItemId, Subject } from '@/access/catalogue'
import type { Lang } from '@/i18n'
import type { SchoolSystem } from '@/lessons/classes'
import type { ThemeMode } from '@/shared/theme'

// The documents saved on the device (IndexedDB, see kv.ts). All of them go into a backup file.
// Changing a shape later: add fields as optional, or give them a default in DEFAULT_SETTINGS / EMPTY_PROGRESS
// (useLocalDoc fills missing fields from the defaults), so older backups still restore.

/** Access control for one item. Layer 1: enabled (off = hidden). Layer 2: locked (opens with earned time) or unlocked. */
export interface AccessRule {
  enabled: boolean
  /** true = always open; false = locked until earned. */
  unlocked: boolean
  /** A parent unlocked it for this day only ("YYYY-MM-DD"). */
  unlockedOn?: string
}

export interface FamilyBirthday {
  id: string
  name: string
  /** 1-12 */
  month: number
  /** 1-31 */
  day: number
}

export interface Settings {
  /** The setup wizard has been finished (or a backup restored). */
  setupDone: boolean
  /** Sample data from "Try the demo"; leaving the demo deletes everything. */
  demo: boolean
  child: {
    /** First name or nickname, shown in the greeting. May stay empty. */
    name: string
    /** Birth month (1-12) and year only, never the day: for the age (birthdays, what is switched on). */
    birthMonth: number
    birthYear: number
    /**
     * The school class the parent chose (its system for the name, and its stage on the skills ladder); it sets
     * the lesson level. null until chosen: then the class is guessed from the age.
     */
    school: { system: SchoolSystem; stage: number } | null
    /** The child's colour (buttons, menu). */
    accent: string
  }
  theme: ThemeMode
  /** The app language; null = the device language. */
  lang: Lang | null
  /**
   * English level (a ladder stage) set by a parent; null = automatic: the class stage, or two stages lower when
   * the app is not in English (English is then a foreign language: pictures and short words first).
   */
  englishStage: number | null
  /** Reading aloud: the chosen voice (null = best available on the device) and speed. */
  voice: { name: string | null; rate: number }
  /** Reading aloud on, or muted: nothing is read, not even by the speaker buttons (radio and stories keep
   * playing). The round speaker button in the status bar and the parent page switch it. */
  readAloud: boolean
  /** The parent PIN, stored only as a salted PBKDF2 hash (see parent/pin.ts). null until the wizard sets it. */
  pin: { salt: string; hash: string; iterations: number } | null
  /** The recovery code for a forgotten PIN, stored only as a hash like the PIN. null on devices set up before it. */
  recovery: { salt: string; hash: string; iterations: number } | null
  /** The parent's email address or secret word for a forgotten PIN, stored only as a hash (see parent/pin.ts). */
  recoveryAnswer: { salt: string; hash: string; iterations: number } | null
  /** A reset asked for without the recovery code: possible 24 hours after `requestedAt`; the right PIN cancels it. */
  pinReset: { requestedAt: number } | null
  access: Record<ItemId, AccessRule>
  rewards: {
    /** Missions a day (1-4). */
    missionsPerDay: number
    /** Questions in one mission (10, 25 or 50); a passed mission gives one star per 10 questions. */
    questionsPerMission: number
    /** Earned minutes per star. */
    minutesPerStar: number
    /** Most earned minutes in one day. */
    maxMinutesPerDay: number
    /** Stars needed this week for the weekly reward, and the reward (shown to the child as the goal). */
    weeklyGoal: number
    weeklyReward: string
  }
  report: {
    /** Where "Email report" sends to (opens the parent's own mail app). Empty = ask in the mail app. */
    email: string
    period: 'day' | 'week' | 'month'
  }
  birthdays: FamilyBirthday[]
  /** Reading speed of the stories (1 = as recorded; 0.75 and 0.9 slower). Live radio always plays at 1. */
  storyRate: number
  /** Extra radio stations a parent added (any HTTPS audio stream). */
  stations: { id: string; name: string; url: string }[]
  /** Show the built-in video library (how things are made and work, live animal cams: media/library.ts). */
  videoLibrary: boolean
  /** YouTube videos or playlists a parent picked. */
  videos: { id: string; kind: 'video' | 'playlist'; title: string }[]
  /** One-tap calls: a name and a link (tel:, a WhatsApp or FaceTime link). */
  contacts: { id: string; name: string; link: string }[]
  backup: {
    /** ms since 1970 of the last backup file, or null. */
    lastAt: number | null
    /** Days after which the parent screen reminds to back up. */
    remindDays: number
  }
  updatedAt: number
}

/** A mission result: answers right out of all questions (one try per question). */
export interface Score {
  right: number
  total: number
}

/** A wrong answer, kept so parents can see what their child finds hard. */
export interface Mistake {
  /** "YYYY-MM-DD" */
  day: string
  subject: Subject
  /** The ladder step (skill) the question came from. */
  step: string
  prompt: string
  given: string
  answer: string
}

export interface Progress {
  /** Stars earned per day, "YYYY-MM-DD" → count. */
  stars: Record<string, number>
  /** Missions finished per day, "YYYY-MM-DD" → subjects. */
  missions: Record<string, string[]>
  /** Best score per subject per day. */
  scores: Record<string, Record<string, Score>>
  /** Every answer counted per day and skill step ("YYYY-MM-DD" → step id → right/total): for reports. */
  attempts: Record<string, Record<string, Score>>
  /** The most recent wrong answers (newest last, at most MAX_MISTAKES). */
  mistakes: Mistake[]
  /** Current step on each subject's skills ladder (index into lessons/ladder.ts). */
  levels: Partial<Record<Subject, number>>
  /** Recent results per subject (share right at first try, 0-1, newest last): drives the adaptive level. */
  recent: Partial<Record<Subject, number[]>>
  /** Fingerprints of the questions asked lately (newest last, at most MAX_ASKED per subject): new rounds avoid them. */
  asked: Partial<Record<Subject, string[]>>
  /** Advent doors opened ("YYYY-12-DD"). */
  doors: string[]
  /** Days ("YYYY-MM-DD") whose practice star ("Heute" card, practice/today.ts) was given: one per day at most. */
  practiceStars?: string[]
  updatedAt: number
}

// Reading and writing practice ("Lesen und Schreiben", src/practice). Its own document, so missions and the
// adaptive levels are not touched. Word lists are typed in by a parent and stay on the device.

/** A word list typed in by a parent: 'blitz' for timed reading (Blitzlesen), 'lern' for spelling (Lernwörter). */
export interface WordList {
  id: string
  kind: 'blitz' | 'lern'
  title: string
  words: string[]
  createdAt: number
}

/** One timed reading of a whole list. */
export interface BlitzRun {
  at: number
  ms: number
  words: number
  errors: number
  wrong: string[]
}

/** A letter sound's place in the spaced practice: box 0-3, answers so far, the day it was last practised. */
export interface SoundCard {
  box: number
  seen: number
  right: number
  lastDay: string | null
}

export type WritingKind = 'capitals' | 'fix' | 'stops' | 'nounverb'

export interface WritingRun {
  at: number
  kind: WritingKind
  right: number
  total: number
  mistakes: { prompt: string; given: string; answer: string }[]
}

export interface LernRun {
  at: number
  mode: 'listen' | 'sentence' | 'test'
  right: number
  total: number
  wrong: string[]
}

/** The four parts of the daily practice ("Heute" card). */
export type PracticePart = 'blitz' | 'sounds' | 'writing' | 'lern'

export interface Practice {
  wordLists: WordList[]
  blitz: Record<string, { runs: BlitzRun[]; bestMs: number | null }>
  sounds: Record<string, SoundCard>
  /** Finished letter-sound sessions (for the "Heute" card, the report and the CSV). */
  soundRuns: { at: number; right: number; total: number }[]
  /** A short recorded clip per sound (data URL), made by a parent. */
  clips: Record<string, string>
  /** Writing rounds; `recent` holds the last items asked, so a new round avoids them. */
  writing: { runs: WritingRun[]; recent: string[] }
  /** Spelling-word runs per list; `review` = words marked "noch üben", asked first next time. */
  lern: Record<string, { runs: LernRun[]; review: string[]; known: string[] }>
  settings: {
    /** Blitzlesen runs a day (the dots). */
    blitzPerDay: number
    /** Mistakes allowed for a new best time. */
    blitzAllowedErrors: number
    /** Minutes of practice a day the parent plans for. */
    dailyMinutes: number
    /** Letter groups (sch, ei, au…) practised as well as the single letters. */
    soundsSet2: boolean
    /** The parts on today's checklist ("Heute" card). */
    today: Record<PracticePart, boolean>
  }
  updatedAt: number
}

export const EMPTY_PRACTICE: Practice = {
  wordLists: [],
  blitz: {},
  sounds: {},
  soundRuns: [],
  clips: {},
  writing: { runs: [], recent: [] },
  lern: {},
  settings: { blitzPerDay: 3, blitzAllowedErrors: 0, dailyMinutes: 20, soundsSet2: false, today: { blitz: true, sounds: true, writing: true, lern: true } },
  updatedAt: 0,
}

/** Seconds per area per day ("YYYY-MM-DD" → area → seconds). Areas: "mission:maths", "game:snake", "home"… */
export interface Usage {
  days: Record<string, Record<string, number>>
  /** Earned time used per day, in seconds. */
  earnedUsed: Record<string, number>
  updatedAt: number
}

export const ACCENTS = ['#5b6cf0', '#e2557e', '#178c84', '#e08a1e', '#8b5cf6', '#22a06b'] as const

export const DEFAULT_SETTINGS: Settings = {
  setupDone: false,
  demo: false,
  child: { name: '', birthMonth: 1, birthYear: new Date().getFullYear() - 6, school: null, accent: ACCENTS[0] },
  theme: 'system',
  lang: null,
  englishStage: null,
  voice: { name: null, rate: 0.9 },
  readAloud: true,
  pin: null,
  recovery: null,
  recoveryAnswer: null,
  pinReset: null,
  // Filled by the setup wizard (access/starter.ts); this default only matters before the wizard has run.
  access: {} as Record<ItemId, AccessRule>,
  rewards: { missionsPerDay: 3, questionsPerMission: 10, minutesPerStar: 10, maxMinutesPerDay: 45, weeklyGoal: 12, weeklyReward: '' },
  report: { email: '', period: 'week' },
  birthdays: [],
  storyRate: 1,
  videoLibrary: true,
  stations: [],
  videos: [],
  contacts: [],
  backup: { lastAt: null, remindDays: 7 },
  updatedAt: 0,
}

/** How many recent questions per subject a new round avoids (about 6 rounds of 50, or 30 of 10). */
export const MAX_ASKED = 300

export const EMPTY_PROGRESS: Progress = { stars: {}, missions: {}, scores: {}, attempts: {}, mistakes: [], levels: {}, recent: {}, asked: {}, doors: [], practiceStars: [], updatedAt: 0 }

export const MAX_MISTAKES = 200
export const EMPTY_USAGE: Usage = { days: {}, earnedUsed: {}, updatedAt: 0 }
