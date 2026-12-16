import type { WritingKind, WritingRun } from '@/data/types'
import { shuffleWords } from './blitz'
import { NOUNS, SENTENCES, type Sentence, type Token, VERBS } from './sentences'

// Richtig schreiben: the rules of Klasse 2. A sentence starts with a capital letter, nouns are capitalised,
// everything else inside a sentence is lowercase, and a sentence ends with a full stop.
// Pure functions (tested in writing.test.ts).

/** Items per round; a "Wo endet der Satz?" item is a passage of three sentences, so it has fewer. */
export const ROUND_SIZE: Record<WritingKind, number> = { capitals: 8, fix: 8, stops: 4, nounverb: 8 }
export const SENTENCES_PER_PASSAGE = 3
/** How many recent items a new round avoids. */
export const RECENT = 40

/** Indexes of the words that are written with a capital: the first word and every noun. */
export const capitalisedIndexes = (tokens: readonly Token[]) => tokens.flatMap((t, i) => (i === 0 || t.kind === 'noun' ? [i] : []))

export type ChipResult = 'right' | 'wrong' | 'missed' | 'none'

/** Checks the words a child tapped as "needs a capital": per word, and whether all are right. */
export function checkCapitals(selected: readonly number[], tokens: readonly Token[]): { ok: boolean; chips: ChipResult[] } {
  const need = new Set(capitalisedIndexes(tokens))
  const chips = tokens.map((_, i): ChipResult => (selected.includes(i) ? (need.has(i) ? 'right' : 'wrong') : need.has(i) ? 'missed' : 'none'))
  return { ok: chips.every((c) => c === 'right' || c === 'none'), chips }
}

export interface WordResult {
  expected: string
  given: string
  ok: boolean
}

/**
 * A typed answer compared word by word with the right one: case-sensitive, punctuation counts (a missing full
 * stop is a mistake), extra spaces do not. Missing words show as given "", extra ones as expected "".
 */
export function compareTyped(typed: string, expected: string): { ok: boolean; words: WordResult[] } {
  const a = typed.trim().split(/\s+/).filter(Boolean)
  const b = expected.trim().split(/\s+/).filter(Boolean)
  const words: WordResult[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const given = a[i] ?? ''
    const exp = b[i] ?? ''
    words.push({ expected: exp, given, ok: given === exp })
  }
  return { ok: words.every((w) => w.ok), words }
}

/** A sentence in capitals without its full stop: "DER HUND BELLT LAUT". */
export const shouted = (s: Sentence) => s.tokens.map((t) => t.word.toLocaleUpperCase('de')).join(' ')

/** The words of a passage run together: no full stops, and sentence starts lowercase unless they are nouns. */
export function runTogether(sentences: readonly Sentence[]): string[] {
  return sentences.flatMap((s) => s.tokens.map((t, i) => (i === 0 && t.kind !== 'noun' ? t.word.toLocaleLowerCase('de') : t.word)))
}

/** The gaps (after word i of the run-together passage) where a full stop belongs; the last word's is given. */
export function stopPositions(sentences: readonly Sentence[]): number[] {
  const out: number[] = []
  let n = 0
  for (const s of sentences) {
    n += s.tokens.length
    out.push(n - 1)
  }
  return out.slice(0, -1)
}

export type Round =
  | { kind: 'capitals' | 'fix'; keys: string[]; sentences: Sentence[] }
  | { kind: 'stops'; keys: string[]; passages: Sentence[][] }
  | { kind: 'nounverb'; keys: string[]; words: NounVerb[] }

export type NounVerb = { key: string; word: string; noun: true; article: string } | { key: string; word: string; noun: false; infinitive: string }

const ALL_WORDS: NounVerb[] = [
  ...NOUNS.map((n): NounVerb => ({ key: `n:${n.word}`, word: n.word, noun: true, article: n.article })),
  ...VERBS.map((v): NounVerb => ({ key: `v:${v.word}`, word: v.word, noun: false, infinitive: v.infinitive })),
]

/** Fresh items first (not among `recent`), then the rest, each group shuffled. */
function pickFresh<T extends { key: string }>(all: readonly T[], n: number, random: () => number, recent: readonly string[]): T[] {
  const fresh = all.filter((x) => !recent.includes(x.key))
  const old = all.filter((x) => recent.includes(x.key))
  return [...shuffleWords(fresh, random), ...shuffleWords(old, random)].slice(0, n)
}

/** A new round of one kind, avoiding the items asked lately (`recent`, newest last). */
export function makeRound(kind: WritingKind, random: () => number = Math.random, recent: readonly string[] = []): Round {
  const avoid = recent.slice(-RECENT)
  const withKeys = SENTENCES.map((s) => ({ ...s, key: s.id }))
  if (kind === 'nounverb') {
    const words = pickFresh(ALL_WORDS, ROUND_SIZE.nounverb, random, avoid)
    return { kind, keys: words.map((w) => w.key), words }
  }
  if (kind === 'stops') {
    const picked = pickFresh(withKeys, ROUND_SIZE.stops * SENTENCES_PER_PASSAGE, random, avoid)
    const passages = Array.from({ length: ROUND_SIZE.stops }, (_, i) => picked.slice(i * SENTENCES_PER_PASSAGE, (i + 1) * SENTENCES_PER_PASSAGE))
    return { kind, keys: picked.map((s) => s.key), passages }
  }
  const sentences = pickFresh(withKeys, ROUND_SIZE[kind], random, avoid)
  return { kind, keys: sentences.map((s) => s.key), sentences }
}

/** Adds a round's items to the recent list (newest last, at most RECENT). */
export const rememberRecent = (recent: readonly string[], keys: readonly string[]) => [...recent.filter((k) => !keys.includes(k)), ...keys].slice(-RECENT)

/** The words written wrong most often in the rounds (the right forms), for the parents' "needs practice" list. */
export function wordsToPractise(runs: readonly WritingRun[], n = 10): { word: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const r of runs)
    for (const m of r.mistakes) {
      // A mistake's answer may be a whole sentence: count the words that differ from what was given.
      const given = m.given.split(/\s+/)
      m.answer.split(/\s+/).forEach((w, i) => {
        if (w && given[i] !== w) counts.set(w, (counts.get(w) ?? 0) + 1)
      })
    }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([word, count]) => ({ word, count }))
}
