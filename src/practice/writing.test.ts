import { describe, expect, it } from 'vitest'
import { NOUNS, SENTENCES, VERBS } from './sentences'
import { capitalisedIndexes, checkCapitals, compareTyped, makeRound, rememberRecent, RECENT, ROUND_SIZE, runTogether, shouted, stopPositions, wordsToPractise } from './writing'

const upperFirst = (w: string) => w.charAt(0) !== w.charAt(0).toLocaleLowerCase('de')

describe('sentence bank', () => {
  it('has 80 sentences of 4 to 8 words, each one idea with a full stop', () => {
    expect(SENTENCES).toHaveLength(80)
    for (const s of SENTENCES) {
      expect(s.tokens.length).toBeGreaterThanOrEqual(4)
      expect(s.tokens.length).toBeLessThanOrEqual(8)
      expect(s.text.endsWith('.')).toBe(true)
      expect(s.text).not.toMatch(/[,!?;:]/)
    }
    expect(new Set(SENTENCES.map((s) => s.text)).size).toBe(80)
  })
  it('capitalises exactly the first word and the nouns', () => {
    for (const s of SENTENCES) {
      const need = new Set(capitalisedIndexes(s.tokens))
      s.tokens.forEach((t, i) => expect(`${s.id} ${t.word}: ${upperFirst(t.word)}`).toBe(`${s.id} ${t.word}: ${need.has(i)}`))
      expect(s.tokens.some((t) => t.kind === 'verb')).toBe(true)
    }
  })
  it('has 60 nouns and 60 verbs, none of them both', () => {
    expect(NOUNS).toHaveLength(60)
    expect(VERBS).toHaveLength(60)
    expect(NOUNS.every((n) => upperFirst(n.word))).toBe(true)
    expect(VERBS.every((v) => !upperFirst(v.word) && v.infinitive.endsWith('n'))).toBe(true)
    const nouns = new Set(NOUNS.map((n) => n.word.toLocaleLowerCase('de')))
    expect(VERBS.filter((v) => nouns.has(v.word))).toEqual([])
    expect(new Set(VERBS.map((v) => v.word)).size).toBe(60)
  })
})

describe('Richtig schreiben', () => {
  const s = SENTENCES[0] // Der Hund bellt laut.
  it('checks the tapped capitals', () => {
    expect(capitalisedIndexes(s.tokens)).toEqual([0, 1])
    expect(checkCapitals([0, 1], s.tokens).ok).toBe(true)
    expect(checkCapitals([1, 2], s.tokens)).toEqual({ ok: false, chips: ['missed', 'right', 'wrong', 'none'] })
  })
  it('compares typed sentences word by word, case-sensitive', () => {
    expect(compareTyped('Der  Hund bellt laut. ', 'Der Hund bellt laut.').ok).toBe(true)
    const r = compareTyped('der Hund Bellt laut', 'Der Hund bellt laut.')
    expect(r.ok).toBe(false)
    expect(r.words.map((w) => w.ok)).toEqual([false, true, false, false])
    expect(compareTyped('Der Hund', 'Der Hund bellt').words[2]).toEqual({ expected: 'bellt', given: '', ok: false })
    expect(compareTyped('Hund Hund', 'Hund').words[1]).toEqual({ expected: '', given: 'Hund', ok: false })
  })
  it('shows a sentence in capitals and runs sentences together', () => {
    expect(shouted(s)).toBe('DER HUND BELLT LAUT')
    const passage = [SENTENCES[0], SENTENCES[2], SENTENCES[3]] // Der Hund bellt laut. Wir spielen im Garten. Mama kocht heute Nudeln.
    expect(runTogether(passage).join(' ')).toBe('der Hund bellt laut wir spielen im Garten Mama kocht heute Nudeln')
    expect(stopPositions(passage)).toEqual([3, 7])
  })
  it('makes rounds that avoid the last items asked', () => {
    let seed = 7
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const first = makeRound('capitals', random)
    expect(first.keys).toHaveLength(ROUND_SIZE.capitals)
    const second = makeRound('capitals', random, first.keys)
    expect(second.keys.filter((k) => first.keys.includes(k))).toEqual([])
    const stops = makeRound('stops', random)
    expect(stops.kind === 'stops' && stops.passages.every((p) => p.length === 3)).toBe(true)
    const nv = makeRound('nounverb', random)
    expect(nv.keys).toHaveLength(8)
    expect(rememberRecent(Array.from({ length: 45 }, (_, i) => `x${i}`), ['a'])).toHaveLength(RECENT)
  })
  it('lists the words written wrong most often', () => {
    const runs = [
      { at: 1, kind: 'fix' as const, right: 0, total: 1, mistakes: [{ prompt: 'DER HUND', given: 'der hund', answer: 'Der Hund' }] },
      { at: 2, kind: 'nounverb' as const, right: 0, total: 1, mistakes: [{ prompt: 'hund', given: 'hund (Verb)', answer: 'Hund' }] },
    ]
    expect(wordsToPractise(runs)).toEqual([
      { word: 'Hund', count: 2 },
      { word: 'Der', count: 1 },
    ])
  })
})
