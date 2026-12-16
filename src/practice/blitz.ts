import type { BlitzRun } from '@/data/types'
import { isoDate } from '@/shared/date'

// Blitzlesen: the child reads a whole word list aloud, as fast as possible but without mistakes, a few times a
// day. A parent marks the words read wrong; the best time without (too many) mistakes is the "Pokal".
// Pure functions (tested in blitz.test.ts).

export const MAX_WORDS = 60

/** A parent's pasted list → words: split on new lines, commas and spaces; no empties or duplicates (case-sensitive). */
export function parseWordList(text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/[\s,;]+/)) {
    const w = raw.trim()
    if (w && !out.includes(w)) out.push(w)
    if (out.length === MAX_WORDS) break
  }
  return out
}

/** A new order for every run (Fisher–Yates), so the child reads the words and not a remembered order. */
export function shuffleWords<T>(words: readonly T[], random: () => number = Math.random): T[] {
  const a = [...words]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface RunSummary {
  seconds: number
  errors: number
  /** Share read right, 0-1. */
  accuracy: number
  wordsPerMinute: number
}

export function summariseRun({ ms, words, wrong }: { ms: number; words: number; wrong: readonly string[] }): RunSummary {
  const errors = wrong.length
  const seconds = Math.round(ms / 100) / 10
  return {
    seconds,
    errors,
    accuracy: words > 0 ? (words - errors) / words : 0,
    wordsPerMinute: ms > 0 ? Math.round(((words - errors) * 60_000) / ms) : 0,
  }
}

/** A new best time: not more mistakes than allowed, and faster than the best so far (or the first). */
export const isNewBest = (run: Pick<BlitzRun, 'ms' | 'errors'>, bestMs: number | null, allowedErrors: number) => run.errors <= allowedErrors && (bestMs === null || run.ms < bestMs)

const dayOf = (at: number) => isoDate(new Date(at))

/** Runs on a day ("YYYY-MM-DD"). */
export const runsToday = (runs: readonly { at: number }[], day: string) => runs.filter((r) => dayOf(r.at) === day).length

/** The day's dots: one per planned run, filled when done (extra runs fill nothing more). */
export function todayDots(runs: readonly { at: number }[], day: string, target: number): boolean[] {
  const done = runsToday(runs, day)
  return Array.from({ length: target }, (_, i) => i < done)
}

/** The `n` words marked wrong most often (ties: the one marked wrong most recently first). */
export function problemWords(runs: readonly BlitzRun[], n: number): { word: string; count: number }[] {
  const counts = new Map<string, { count: number; last: number }>()
  runs.forEach((r, i) => {
    for (const w of r.wrong) counts.set(w, { count: (counts.get(w)?.count ?? 0) + 1, last: i })
  })
  return [...counts]
    .sort((a, b) => b[1].count - a[1].count || b[1].last - a[1].last)
    .slice(0, n)
    .map(([word, { count }]) => ({ word, count }))
}

/** The best time of a list's runs (no more mistakes than allowed), recomputed, e.g. after the setting changes. */
export function bestOf(runs: readonly BlitzRun[], allowedErrors: number): number | null {
  let best: number | null = null
  for (const r of runs) if (isNewBest(r, best, allowedErrors)) best = r.ms
  return best
}

/**
 * A starter list of very common short German words (articles, pronouns, simple verbs, prepositions; no nouns),
 * written for this app. It is not any school's list: parents type in the class's list each week.
 */
export const STARTER_WORDS = [
  'der', 'die', 'das', 'und', 'ist', 'ich', 'du', 'er', 'sie', 'es',
  'wir', 'ihr', 'ein', 'eine', 'mit', 'auf', 'in', 'im', 'zu', 'von',
  'hat', 'bin', 'sind', 'war', 'nicht', 'auch', 'aber', 'kann', 'geht', 'wie',
]
