import type { LernRun } from '@/data/types'
import { shuffleWords } from './blitz'

// Lernwörter: the week's spelling words, typed in by a parent. Hear a word, write it (on paper or typed), then
// a short sentence with a known word, and a test. Words marked "noch üben" come first next time.
// Pure functions (tested in lern.test.ts); the typed comparison is compareTyped from writing.ts.

/** Words to practise in a new order: the "noch üben" words first, then the rest, each part shuffled. */
export function orderWords(words: readonly string[], review: readonly string[], random: () => number = Math.random): string[] {
  const again = words.filter((w) => review.includes(w))
  const rest = words.filter((w) => !review.includes(w))
  return [...shuffleWords(again, random), ...shuffleWords(rest, random)]
}

export interface WordAnswer {
  word: string
  right: boolean
}

/** A finished session as a run to save. */
export function scoreRun(mode: LernRun['mode'], answers: readonly WordAnswer[], at: number): LernRun {
  return { at, mode, right: answers.filter((a) => a.right).length, total: answers.length, wrong: answers.filter((a) => !a.right).map((a) => a.word) }
}

/** After a session: words written wrong are kept for next time, words written right leave the list and count as known. */
export function afterSession(state: { review: string[]; known: string[] }, answers: readonly WordAnswer[]): { review: string[]; known: string[] } {
  const wrong = answers.filter((a) => !a.right).map((a) => a.word)
  const right = answers.filter((a) => a.right).map((a) => a.word)
  return {
    review: [...state.review.filter((w) => !right.includes(w)), ...wrong.filter((w) => !state.review.includes(w))],
    known: [...state.known.filter((w) => !wrong.includes(w)), ...right.filter((w) => !state.known.includes(w))],
  }
}

/** Share right (0-100) of the last `n` test runs, oldest first, for the small trend. */
export const testTrend = (runs: readonly LernRun[], n = 8) =>
  runs
    .filter((r) => r.mode === 'test' && r.total > 0)
    .slice(-n)
    .map((r) => Math.round((r.right / r.total) * 100))
