import { describe, expect, it } from 'vitest'
import { EMPTY_PROGRESS } from '@/data/types'
import { seeded } from '@/lessons/question'
import { adventShown, canOpen, CHRISTMAS_WORLD, DOORS, GRID_ORDER, isOpened, openDoor, playableDoors, sleepsUntil, wordRound } from './advent'

const dec = (day: number) => new Date(2026, 11, day, 10)

describe('advent calendar', () => {
  it('has 24 doors, each once in the grid, every text in three languages, all words different', () => {
    expect(DOORS.map((d) => d.day)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1))
    expect([...GRID_ORDER].sort((a, b) => a - b)).toEqual(DOORS.map((d) => d.day))
    for (const lang of ['en', 'de', 'fr'] as const) {
      expect(new Set(DOORS.map((d) => d.word[lang])).size).toBe(24)
      for (const d of DOORS) expect(d.fact[lang].length > 10, `${lang} ${d.day}`).toBe(true)
    }
    expect(new Set(DOORS.map((d) => d.emoji)).size).toBe(24)
  })
  it('is shown in December only; a door opens from its own day, missed ones later', () => {
    expect(adventShown(new Date(2026, 10, 30))).toBe(false)
    expect(adventShown(dec(1))).toBe(true)
    expect(adventShown(dec(31))).toBe(true)
    expect(canOpen(5, dec(4))).toBe(false)
    expect(canOpen(5, dec(5))).toBe(true)
    expect(canOpen(5, dec(20))).toBe(true)
    expect(sleepsUntil(5, dec(2))).toBe(3)
  })
  it('opens a door once, and not before its day; earns no stars (the streak stays about learning)', () => {
    let p = openDoor(EMPTY_PROGRESS, 3, dec(3), 1)
    expect(isOpened(p, 3, dec(3))).toBe(true)
    expect(p.stars).toEqual({})
    expect(openDoor(p, 3, dec(3), 2)).toBe(p)
    p = openDoor(p, 10, dec(3), 3)
    expect(isOpened(p, 10, dec(3))).toBe(false)
  })
  it('the word game uses only the doors so far, with three different words and the right one', () => {
    expect(wordRound(playableDoors(dec(2)), 'de')).toBeNull()
    const r = seeded(4)
    for (let i = 0; i < 200; i++) {
      const round = wordRound(playableDoors(dec(10)), 'de', r)!
      expect(round.door.day).toBeLessThanOrEqual(10)
      expect(['en', 'de']).toContain(round.ask)
      expect(new Set(round.choices).size).toBe(3)
      expect(round.choices).toContain(round.door.word[round.ask])
    }
    expect(wordRound(playableDoors(dec(10)), 'en', seeded(1))!.ask).toBe('en')
  })
  it('Christmas around the world: eight countries with texts in three languages', () => {
    expect(CHRISTMAS_WORLD).toHaveLength(8)
    for (const c of CHRISTMAS_WORLD) for (const lang of ['en', 'de', 'fr'] as const) expect(c.text[lang].length > 20 && c.name[lang].length > 1).toBe(true)
  })
  it('every picture exists', () => {
    const files = new Set(Object.keys(import.meta.glob('/public/emoji/*.png')).map((f) => f.slice('/public/emoji/'.length, -4)))
    expect([...DOORS, ...CHRISTMAS_WORLD].map((x) => x.emoji).filter((e) => !files.has(e))).toEqual([])
  })
})
