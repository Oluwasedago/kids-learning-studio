import { describe, expect, it } from 'vitest'
import { activeSounds, answerCard, cardState, dataUrlBytes, dueCards, isDue, letterChoices, SOUNDS } from './sounds'

describe('Laute lernen', () => {
  it('has one card per sound, each with a hint', () => {
    expect(new Set(SOUNDS.map((s) => s.key)).size).toBe(SOUNDS.length)
    expect(SOUNDS.every((s) => s.hint.length > 3 && s.upper.charAt(0) === s.upper.charAt(0).toUpperCase())).toBe(true)
    expect(activeSounds(false)).toHaveLength(25)
    expect(activeSounds(true)).toHaveLength(SOUNDS.length)
  })
  it('moves a card up one box when right, back to box 0 when wrong', () => {
    const a = answerCard(undefined, true, '2026-12-16')
    expect(a).toEqual({ box: 1, seen: 1, right: 1, lastDay: '2026-12-16' })
    const b = answerCard(answerCard(answerCard(a, true, '2026-12-17'), true, '2026-12-20'), true, '2026-12-27')
    expect(b.box).toBe(3)
    expect(answerCard(b, false, '2026-12-28')).toMatchObject({ box: 0, seen: 5, right: 4 })
  })
  it('brings cards back after 0, 1, 3 and 7 days', () => {
    expect(isDue({ box: 0, seen: 1, right: 0, lastDay: '2026-12-16' }, '2026-12-16')).toBe(true)
    expect(isDue({ box: 1, seen: 1, right: 1, lastDay: '2026-12-16' }, '2026-12-16')).toBe(false)
    expect(isDue({ box: 1, seen: 1, right: 1, lastDay: '2026-12-16' }, '2026-12-17')).toBe(true)
    expect(isDue({ box: 2, seen: 2, right: 2, lastDay: '2026-12-16' }, '2026-12-18')).toBe(false)
    expect(isDue({ box: 2, seen: 2, right: 2, lastDay: '2026-12-16' }, '2026-12-19')).toBe(true)
    expect(isDue({ box: 3, seen: 3, right: 3, lastDay: '2026-12-01' }, '2026-12-08')).toBe(true)
  })
  it('picks due cards first (lowest box, oldest), new cards last, up to the limit', () => {
    const sounds = {
      a: { box: 2, seen: 2, right: 2, lastDay: '2026-12-10' },
      e: { box: 0, seen: 1, right: 0, lastDay: '2026-12-15' },
      i: { box: 3, seen: 3, right: 3, lastDay: '2026-12-15' }, // not due yet
      o: { box: 0, seen: 1, right: 0, lastDay: '2026-12-12' },
    }
    expect(dueCards(sounds, ['a', 'e', 'i', 'o', 'u', 'm'], '2026-12-16')).toEqual(['o', 'e', 'a', 'u', 'm'])
    expect(dueCards(sounds, ['a', 'e', 'i', 'o', 'u', 'm'], '2026-12-16', 2)).toEqual(['o', 'e'])
    expect(dueCards({}, activeSounds(false), '2026-12-16')).toHaveLength(10)
  })
  it('offers the right letter and two others of the same set', () => {
    for (const key of ['f', 'sch']) {
      const c = letterChoices(key)
      expect(c).toHaveLength(3)
      expect(c).toContain(key)
      expect(new Set(c).size).toBe(3)
    }
  })
  it('colours cards by box and measures clips', () => {
    expect(cardState(undefined)).toBe('new')
    expect(cardState({ box: 2, seen: 2, right: 2, lastDay: null })).toBe(2)
    expect(dataUrlBytes('data:audio/webm;base64,AAAA')).toBe(3)
  })
})
