import type { Subject } from '@/access/catalogue'
import type { Lang } from '@/i18n'
import { ENGLISH } from './english'
import { MATHS } from './maths'
import { PATTERNS } from './patterns'
import type { Question, Random } from './question'
import type { Step } from './step'
import { WORLD } from './world'

// The skills ladder: per subject, steps from easiest to hardest, each tagged with a Cambridge Primary stage.
//
// How stages line up with ages and other school systems (by the usual age of the children; approximate):
//
//   Stage   Age     Cambridge Primary   England    US             Berlin
//   0       4–5     (early years)       Reception  Pre-K          Kita / Vorschule
//   1       5–6     Stage 1             Year 1     Kindergarten   Kita / Vorschule
//   2       6–7     Stage 2             Year 2     Grade 1        Klasse 1
//   3       7–8     Stage 3             Year 3     Grade 2        Klasse 2
//   4       8–9     Stage 4             Year 4     Grade 3        Klasse 3
//   5       9–10    Stage 5             Year 5     Grade 4        Klasse 4
//   6       10–11   Stage 6             Year 6     Grade 5        Klasse 5
//
// Status: Cambridge Primary covers ages 5–11 in Stages 1–6 (as Cambridge describes it); the one-year-per-stage
// ages above, the US/Berlin columns and the skill-to-stage placement are ASSUMED from the usual order of these
// topics, to verify against each curriculum framework before v1 (ROADMAP.md). Content differs between systems,
// so the app shows these as "about", never "equals".

export const LADDERS: Record<Subject, Step[]> = { maths: MATHS, english: ENGLISH, world: WORLD, patterns: PATTERNS }

export interface StageTags {
  cambridge: string
  us: string
  berlin: string
}

/** School-system labels for a stage (approximate, see the table above). Pure (tested). */
export function stageTags(stage: number): StageTags {
  const s = Math.max(0, Math.min(6, stage))
  return {
    cambridge: s === 0 ? 'Early years' : `Stage ${s}`,
    us: s === 0 ? 'Pre-K' : s === 1 ? 'Kindergarten' : `Grade ${s - 1}`,
    berlin: s <= 1 ? 'Kita / Vorschule' : `Klasse ${s - 1}`,
  }
}

/** The stage that matches an age (age 5 → Stage 1): only a first guess of the class; the parent sets the class. */
export const stageForAge = (age: number) => Math.max(0, Math.min(6, age - 4))

/**
 * The English stage of a child who learns English as a foreign language (the app runs in German or French): two
 * stages below the class, so Klasse 2 or Year 2 (stage 3) starts with pictures and short words, not spelling and
 * the past tense. Many schools start English (or another foreign language) in the third school year. Pure (tested).
 */
export const foreignEnglishStage = (stage: number) => Math.max(0, stage - 2)

/** Where a child of a class (its stage) starts on a subject: the middle step of that stage, not its easiest one. Pure (tested). */
export function startLevel(subject: Subject, stage: number): number {
  const steps = LADDERS[subject]
  const first = steps.findIndex((s) => s.stage >= stage)
  if (first === -1) return steps.length - 1
  let last = first
  while (last + 1 < steps.length && steps[last + 1].stage === steps[first].stage) last++
  return Math.floor((first + last) / 2)
}

/**
 * The steps a child of a class works on: from the first step of the class's stage (never below the class, so a new
 * class moves the child up at once) to the end of the stage above (a stretch). The adaptive level stays inside; a
 * parent changes the class to go further. Pure (tested).
 */
export function levelRange(subject: Subject, stage: number): { min: number; max: number } {
  const steps = LADDERS[subject]
  const start = startLevel(subject, stage)
  const first = steps.findIndex((s) => s.stage >= stage)
  let max = start
  while (max + 1 < steps.length && steps[max + 1].stage <= stage + 1) max++
  return { min: Math.min(first === -1 ? start : first, start), max }
}

/** A saved level kept inside the range of the child's (maybe new) class. Pure (tested). */
export const clampLevel = (subject: Subject, stage: number, level: number) => {
  const { min, max } = levelRange(subject, stage)
  return Math.max(min, Math.min(max, level))
}

/** A mission is passed (ticked off, stars) with at least 70 % right: 7 of 10, 18 of 25, 35 of 50. Pure (tested). */
export const passMark = (total: number) => Math.ceil(total * 0.7 - 1e-9)

/** Stars for a passed mission: one per 10 questions, rounded (10 → 1, 25 → 3, 50 → 5). Pure (tested). */
export const starsFor = (total: number) => Math.max(1, Math.round(total / 10))

/** A round counts as strong at 80 % right or more, very strong at 90 %, weak at 40 % or less. */
export const STRONG = 0.8
export const VERY_STRONG = 0.9
export const WEAK = 0.4

/**
 * The adaptive step: after one very strong round or two strong rounds in a row, one step up; after a weak round,
 * one step down.
 * `recent` holds the last results on the current step (0-1); it starts afresh after a change. Pure (tested).
 */
export function adapt(level: number, recent: number[], result: number, maxLevel: number): { level: number; recent: number[] } {
  const history = [...recent, result].slice(-2)
  if (result <= WEAK && level > 0) return { level: level - 1, recent: [] }
  const up = result >= VERY_STRONG || (history.length === 2 && history.every((x) => x >= STRONG))
  if (up && level < maxLevel) return { level: level + 1, recent: [] }
  return { level, recent: history }
}

/** Mission lengths a parent can choose; the default is the first. */
export const MISSION_LENGTHS = [10, 25, 50] as const
export const QUESTIONS_PER_MISSION = MISSION_LENGTHS[0]

/**
 * A mission round: a tenth warm-up questions from the step below (revision), then questions from the current
 * step, no question twice. When the current step has no new questions left (a long round on a small step,
 * like "a" or "an"), it goes on with revision from the steps below, and only then repeats a question, never
 * twice in a row. Pure with a seeded `r` (tested).
 */
/**
 * A short fingerprint of a question: the same prompt, picture and right answer, whatever the order of the buttons
 * (FNV-1a hash, so hundreds fit in the saved progress). Pure (tested).
 */
export function questionKey(q: Question): string {
  const text = JSON.stringify([q.prompt, q.visual, q.choices[q.answer]])
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

export function makeRound(
  subject: Subject,
  level: number,
  r: Random = Math.random,
  count: number = QUESTIONS_PER_MISSION,
  lang: Lang = 'en',
  /** Questions asked lately (questionKey): used only when a step has nothing new left. */
  avoid: ReadonlySet<string> = new Set(),
): Question[] {
  const steps = LADDERS[subject]
  const at = Math.max(0, Math.min(level, steps.length - 1))
  const warmUps = at > 0 ? Math.round(count / 10) : 0
  const out: Question[] = []
  const key = questionKey
  const seen = new Set<string>()
  /**
   * Adds up to `n` questions from a step: 'fresh' ones (not in this round and not asked lately), then 'unique'
   * ones (not in this round), and only then 'repeat' (never twice in a row). Gives up on a step after many tries.
   */
  const fill = (step: Step, n: number, mode: 'fresh' | 'unique' | 'repeat') => {
    for (let added = 0, misses = 0; added < n && misses < 60; ) {
      const q = { ...step.make(r, lang), step: step.id }
      const k = key(q)
      const repeatOk = mode === 'repeat' && (out.length === 0 || key(out[out.length - 1]) !== k)
      if ((!seen.has(k) && (mode !== 'fresh' || !avoid.has(k))) || repeatOk) {
        seen.add(k)
        out.push(q)
        added++
        misses = 0
      } else misses++
    }
  }
  if (warmUps > 0) {
    fill(steps[at - 1], warmUps, 'fresh')
    fill(steps[at - 1], warmUps - out.length, 'unique')
  }
  // The child's step: new questions first, then ones asked a while ago, then revision from the steps below.
  fill(steps[at], count - out.length, 'fresh')
  for (let below = at - 1; below >= 0 && out.length < count; below--) fill(steps[below], count - out.length, 'fresh')
  fill(steps[at], count - out.length, 'unique')
  for (let below = at - 1; below >= 0 && out.length < count; below--) fill(steps[below], count - out.length, 'unique')
  if (out.length < count) fill(steps[at], count - out.length, 'repeat')
  return out
}
