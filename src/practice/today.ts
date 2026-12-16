import type { Practice, PracticePart } from '@/data/types'
import { isoDate } from '@/shared/date'
import { runsToday } from './blitz'

// The "Heute" card: today's practice as a checklist, and the CSV export for parents. Pure (tested in today.test.ts).

export const PARTS: PracticePart[] = ['blitz', 'sounds', 'writing', 'lern']

/** About how many minutes each part takes (Blitzlesen: 3 runs of about 2 minutes). Shown to the parent. */
export const PART_MINUTES: Record<PracticePart, number> = { blitz: 3 * 2, sounds: 3, writing: 5, lern: 5 }

const onDay = (at: number, day: string) => isoDate(new Date(at)) === day

export interface TodayItem {
  part: PracticePart
  done: boolean
  /** Runs done and planned (Blitzlesen only). */
  count?: { done: number; target: number }
  minutes: number
}

/** Today's checklist: the parts the parent switched on, each done or not. */
export function todayPlan(p: Practice, day: string): { items: TodayItem[]; allDone: boolean; minutes: number } {
  const blitzRuns = Object.values(p.blitz).reduce((n, b) => n + runsToday(b.runs, day), 0)
  const done: Record<PracticePart, boolean> = {
    blitz: blitzRuns >= p.settings.blitzPerDay,
    sounds: p.soundRuns.some((r) => onDay(r.at, day)),
    writing: p.writing.runs.some((r) => onDay(r.at, day)),
    lern: Object.values(p.lern).some((l) => l.runs.some((r) => onDay(r.at, day))),
  }
  const items = PARTS.filter((part) => p.settings.today[part]).map(
    (part): TodayItem => ({ part, done: done[part], minutes: PART_MINUTES[part], ...(part === 'blitz' ? { count: { done: blitzRuns, target: p.settings.blitzPerDay } } : {}) }),
  )
  return { items, allDone: items.length > 0 && items.every((i) => i.done), minutes: items.reduce((n, i) => n + i.minutes, 0) }
}

export type CsvModule = 'blitzlesen' | 'laute' | 'schreiben' | 'lernwoerter'

/** One row per finished run: counts only, no names and no words. */
export function practiceRows(p: Practice): { at: number; module: CsvModule; seconds: number | null; errors: number; total: number; right: number }[] {
  const rows = [
    ...Object.values(p.blitz).flatMap((b) => b.runs.map((r) => ({ at: r.at, module: 'blitzlesen' as const, seconds: Math.round(r.ms / 100) / 10, errors: r.errors, total: r.words, right: r.words - r.errors }))),
    ...p.soundRuns.map((r) => ({ at: r.at, module: 'laute' as const, seconds: null, errors: r.total - r.right, total: r.total, right: r.right })),
    ...p.writing.runs.map((r) => ({ at: r.at, module: 'schreiben' as const, seconds: null, errors: r.total - r.right, total: r.total, right: r.right })),
    ...Object.values(p.lern).flatMap((l) => l.runs.map((r) => ({ at: r.at, module: 'lernwoerter' as const, seconds: null, errors: r.total - r.right, total: r.total, right: r.right }))),
  ]
  return rows.sort((a, b) => a.at - b.at)
}

/** The CSV file's text (opens in any spreadsheet). */
export function practiceCsv(p: Practice): string {
  const lines = ['date,module,seconds,errors,total,right']
  for (const r of practiceRows(p)) lines.push([isoDate(new Date(r.at)), r.module, r.seconds ?? '', r.errors, r.total, r.right].join(','))
  return `${lines.join('\n')}\n`
}
