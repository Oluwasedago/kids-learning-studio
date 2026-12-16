import { describe, expect, it } from 'vitest'
import type { BlitzRun } from '@/data/types'
import { bestOf, isNewBest, MAX_WORDS, parseWordList, problemWords, runsToday, shuffleWords, STARTER_WORDS, summariseRun, todayDots } from './blitz'

const at = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime()
const run = (over: Partial<BlitzRun> = {}): BlitzRun => ({ at: at('2026-12-16'), ms: 30_000, words: 10, errors: 0, wrong: [], ...over })

describe('Blitzlesen', () => {
  it('reads a pasted list: lines, commas, spaces; no empties or duplicates; case matters', () => {
    expect(parseWordList(' der, die\n\ndas  und\r\nder Hund hund ')).toEqual(['der', 'die', 'das', 'und', 'Hund', 'hund'])
    expect(parseWordList('')).toEqual([])
    const many = Array.from({ length: 80 }, (_, i) => `w${i}`).join(' ')
    expect(parseWordList(many)).toHaveLength(MAX_WORDS)
  })
  it('shuffles into a new order with the same words', () => {
    const words = ['a', 'b', 'c', 'd', 'e']
    let seed = 1
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const out = shuffleWords(words, random)
    expect([...out].sort()).toEqual(words)
    expect(out).not.toEqual(words)
    expect(words).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
  it('summarises a run', () => {
    expect(summariseRun({ ms: 30_000, words: 20, wrong: ['der', 'die'] })).toEqual({ seconds: 30, errors: 2, accuracy: 0.9, wordsPerMinute: 36 })
    expect(summariseRun({ ms: 12_345, words: 0, wrong: [] })).toMatchObject({ seconds: 12.3, accuracy: 0, wordsPerMinute: 0 })
  })
  it('counts a new best only without too many mistakes', () => {
    expect(isNewBest({ ms: 40_000, errors: 0 }, null, 0)).toBe(true)
    expect(isNewBest({ ms: 20_000, errors: 1 }, 30_000, 0)).toBe(false)
    expect(isNewBest({ ms: 20_000, errors: 1 }, 30_000, 1)).toBe(true)
    expect(isNewBest({ ms: 30_000, errors: 0 }, 30_000, 0)).toBe(false)
    expect(bestOf([run({ ms: 50_000 }), run({ ms: 20_000, errors: 2 }), run({ ms: 40_000 })], 0)).toBe(40_000)
    expect(bestOf([], 0)).toBe(null)
  })
  it('counts today’s runs and fills the dots', () => {
    const runs = [run({ at: at('2026-12-15') }), run(), run({ at: at('2026-12-16', 17) })]
    expect(runsToday(runs, '2026-12-16')).toBe(2)
    expect(todayDots(runs, '2026-12-16', 3)).toEqual([true, true, false])
    expect(todayDots([...runs, run(), run()], '2026-12-16', 3)).toEqual([true, true, true])
  })
  it('finds the words read wrong most often', () => {
    const runs = [run({ wrong: ['wie', 'der'] }), run({ wrong: ['wie'] }), run({ wrong: ['und', 'der'] })]
    expect(problemWords(runs, 2)).toEqual([
      { word: 'der', count: 2 },
      { word: 'wie', count: 2 },
    ])
  })
  it('has a starter list of about 30 short words without nouns or duplicates', () => {
    expect(STARTER_WORDS.length).toBeGreaterThanOrEqual(25)
    expect(new Set(STARTER_WORDS).size).toBe(STARTER_WORDS.length)
    // Nouns are capitalised in German: no word of the starter list starts with a capital.
    expect(STARTER_WORDS.every((w) => w === w.toLowerCase())).toBe(true)
  })
})
