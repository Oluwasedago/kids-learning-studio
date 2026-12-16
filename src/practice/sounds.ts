import type { SoundCard } from '@/data/types'
import { daysBetween } from '@/shared/date'

// Laute lernen: letters and their SOUNDS ("fff", not the letter name "Ef"). Speech synthesis usually says a
// lone letter's name, so the app never uses it here: a parent records a short clip per sound (ClipRecorder),
// and every card has a written hint. Pure functions (tested in sounds.test.ts).
//
// The hints were written for this app. Check them with the class teacher against the class's own sound chart
// (Anlauttabelle): schools differ, e.g. in how the short sounds b, d, g, p, t, k are spoken.

export interface SoundDef {
  key: string
  lower: string
  upper: string
  /** "so, not so", in German. */
  hint: string
  set: 1 | 2
}

const card = (key: string, hint: string, set: 1 | 2 = 1): SoundDef => ({ key, lower: key, upper: key.charAt(0).toUpperCase() + key.slice(1), hint, set })

export const SOUNDS: SoundDef[] = [
  // Set 1: vowels, then sounds you can hold, then short sounds.
  card('a', 'aaa wie in „Affe“'),
  card('e', 'eee wie in „Esel“'),
  card('i', 'iii wie in „Igel“'),
  card('o', 'ooo wie in „Ofen“'),
  card('u', 'uuu wie in „Uhu“'),
  card('ä', 'äää wie in „Ähre“'),
  card('ö', 'ööö wie in „Öl“'),
  card('ü', 'üüü wie in „Übung“'),
  card('m', 'mmm, nicht „Em“'),
  card('l', 'lll, nicht „El“'),
  card('f', 'fff, nicht „Ef“'),
  card('s', 'sss wie eine Schlange, nicht „Es“'),
  card('n', 'nnn, nicht „En“'),
  card('r', 'rrr, nicht „Er“'),
  card('h', 'hhh wie ein Hauch, nicht „Ha“'),
  card('w', 'www, nicht „We“'),
  card('j', 'jjj wie in „Jacke“, nicht „Jot“'),
  card('v', 'fff wie in „Vogel“, nicht „Fau“'),
  card('z', 'ts wie in „Zug“, nicht „Zett“'),
  card('b', 'b (ganz kurz), nicht „Be“'),
  card('d', 'd (ganz kurz), nicht „De“'),
  card('g', 'g (ganz kurz), nicht „Ge“'),
  card('p', 'p (ganz kurz), nicht „Pe“'),
  card('t', 't (ganz kurz), nicht „Te“'),
  card('k', 'k (ganz kurz), nicht „Ka“'),
  // Set 2: letter groups that make one sound.
  card('sch', 'schhh wie in „Schaf“, nicht „S-C-H“', 2),
  card('ch', 'chhh wie in „ich“ oder „Dach“', 2),
  card('ei', 'ei wie in „Eis“, nicht „e-i“', 2),
  card('ie', 'langes iii wie in „Biene“, nicht „i-e“', 2),
  card('au', 'au wie in „Auto“', 2),
  card('eu', 'eu wie in „Eule“, nicht „e-u“', 2),
  card('äu', 'äu klingt wie eu, wie in „Häuser“', 2),
  card('sp', 'am Wortanfang schp wie in „Spiel“', 2),
  card('st', 'am Wortanfang scht wie in „Stern“', 2),
  card('pf', 'pf wie in „Pferd“', 2),
  card('qu', 'kw wie in „Qualle“, nicht „Ku“', 2),
]

export const soundByKey = (key: string) => SOUNDS.find((s) => s.key === key)

/** Days until a card in box 0, 1, 2 or 3 comes back. */
export const INTERVALS = [0, 1, 3, 7] as const
export const TOP_BOX = INTERVALS.length - 1

/** A right answer moves a card up one box; a wrong one back to box 0. */
export function answerCard(c: SoundCard | undefined, right: boolean, day: string): SoundCard {
  const cur = c ?? { box: 0, seen: 0, right: 0, lastDay: null }
  return { box: right ? Math.min(TOP_BOX, cur.box + 1) : 0, seen: cur.seen + 1, right: cur.right + (right ? 1 : 0), lastDay: day }
}

const toDate = (day: string) => new Date(`${day}T12:00:00`)

/** Due today: practised before and its interval has passed. */
export const isDue = (c: SoundCard, today: string) => c.lastDay === null || daysBetween(toDate(c.lastDay), toDate(today)) >= INTERVALS[Math.min(c.box, TOP_BOX)]

/**
 * The cards for today's session: due cards first (lowest box, then the longest ago), new cards last, at most
 * `limit`. About 2 to 3 minutes with 10.
 */
export function dueCards(sounds: Record<string, SoundCard>, activeKeys: readonly string[], today: string, limit = 10): string[] {
  const seen = activeKeys.filter((k) => sounds[k] && isDue(sounds[k], today))
  seen.sort((a, b) => sounds[a].box - sounds[b].box || (sounds[a].lastDay ?? '').localeCompare(sounds[b].lastDay ?? ''))
  const fresh = activeKeys.filter((k) => !sounds[k])
  return [...seen, ...fresh].slice(0, limit)
}

/** The sounds practised: set 1, plus set 2 when the parent switched it on. */
export const activeSounds = (withSet2: boolean) => SOUNDS.filter((s) => s.set === 1 || withSet2).map((s) => s.key)

/** "Welcher Buchstabe?": the right one and two others of the same set, shuffled. */
export function letterChoices(key: string, random: () => number = Math.random): string[] {
  const target = soundByKey(key)
  const pool = SOUNDS.filter((s) => s.key !== key && s.set === (target?.set ?? 1)).map((s) => s.lower)
  const others: string[] = []
  while (others.length < 2 && pool.length) others.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
  const all = [target?.lower ?? key, ...others]
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}

/** Colour group of a card in the progress grid: new, or its box. */
export const cardState = (c: SoundCard | undefined): 'new' | 0 | 1 | 2 | 3 => (c ? (Math.min(c.box, TOP_BOX) as 0 | 1 | 2 | 3) : 'new')

/** Largest recorded clip accepted (as stored: a data URL). */
export const MAX_CLIP_BYTES = 150 * 1024
/** Bytes a data URL decodes to (about 3/4 of its base64 part). */
export const dataUrlBytes = (url: string) => Math.floor(((url.length - url.indexOf(',') - 1) * 3) / 4)
