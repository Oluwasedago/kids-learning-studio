import { describe, expect, it } from 'vitest'
import { EMPTY_PRACTICE, EMPTY_PROGRESS, EMPTY_USAGE, type Practice } from '@/data/types'
import { en } from '@/i18n/en'
import { buildReport, mailtoUrl, periodRange, reportText } from './report'

const now = new Date(2026, 9, 21, 12) // Wednesday
const progress = {
  ...EMPTY_PROGRESS,
  stars: { '2026-10-19': 3, '2026-10-20': 2, '2026-10-12': 5 },
  missions: { '2026-10-19': ['maths', 'english', 'world'], '2026-10-20': ['maths', 'patterns'] },
  scores: { '2026-10-19': { maths: { right: 8, total: 8 }, english: { right: 4, total: 8 } }, '2026-10-20': { maths: { right: 6, total: 8 } } },
}
const usage = {
  ...EMPTY_USAGE,
  days: { '2026-10-19': { 'mission:maths': 300, 'game:snake': 600, home: 120 }, '2026-10-21': { 'game:memory': 60 } },
  earnedUsed: { '2026-10-19': 600, '2026-10-21': 60 },
}

describe('reports', () => {
  it('finds the period: day, Monday–Sunday week, calendar month', () => {
    const w = periodRange('week', now)
    expect([w.from.getDate(), w.to.getDate()]).toEqual([19, 25])
    const m = periodRange('month', now)
    expect([m.from.getDate(), m.to.getDate()]).toEqual([1, 31])
    expect(periodRange('day', now)).toEqual({ from: now, to: now })
  })

  it('sums the week: active days, stars, missions, minutes, accuracy per subject', () => {
    const r = buildReport(progress, usage, 'week', now, 7)
    expect(r.activeDays).toBe(3)
    expect(r.stars).toBe(5)
    expect(r.missions).toBe(5)
    expect(r.minutes).toEqual({ learning: 5, games: 11, other: 2, earnedUsed: 11 })
    const maths = r.subjects.find((s) => s.subject === 'maths')!
    expect(maths.missions).toBe(2)
    expect(maths.accuracy).toBeCloseTo(14 / 16)
    expect(r.subjects.find((s) => s.subject === 'patterns')!.accuracy).toBeNull()
  })

  it('writes plain text and a mailto link', () => {
    const text = reportText(buildReport(progress, usage, 'week', now, 7), en, 'Sam')
    expect(text).toContain('Sam')
    expect(text).toContain('Maths')
    const url = mailtoUrl('parent@example.com', 'Report', 'Line 1\nLine 2 & more')
    expect(url).toBe('mailto:parent@example.com?subject=Report&body=Line%201%0ALine%202%20%26%20more')
  })

  it('lists skills that need help (under 70 %, at least 4 tries), weakest first, with examples', () => {
    const p = {
      ...progress,
      attempts: { '2026-10-19': { 'add-10': { right: 2, total: 8 }, 'sub-10': { right: 5, total: 8 }, 'first-letter': { right: 7, total: 8 } }, '2026-10-20': { 'add-10': { right: 1, total: 4 } } },
      mistakes: [
        { day: '2026-10-19', subject: 'maths' as const, step: 'add-10', prompt: 'What is 3 + 4?', given: '6', answer: '7' },
        { day: '2026-10-12', subject: 'maths' as const, step: 'add-10', prompt: 'old week', given: '1', answer: '2' },
      ],
    }
    const r = buildReport(p, usage, 'week', now, 7)
    expect(r.needsHelp.map((h) => [h.step, h.right, h.total])).toEqual([
      ['add-10', 3, 12],
      ['sub-10', 5, 8],
    ])
    expect(r.needsHelp[0].examples.map((m) => m.prompt)).toEqual(['What is 3 + 4?'])
    expect(r.mistakes).toHaveLength(1)
    expect(reportText(r, en, '')).toContain('What is 3 + 4?')
  })

  it('leaves the report as it was when there is no practice in the period', () => {
    const plain = buildReport(progress, usage, 'week', now, 7)
    const withEmpty = buildReport(progress, usage, 'week', now, 7, 'en', EMPTY_PRACTICE)
    expect(withEmpty.practice).toBe(null)
    expect(reportText(withEmpty, en, 'Sam')).toBe(reportText(plain, en, 'Sam'))
  })

  it('adds the practice: runs, best and first/latest reading time, sounds known, writing accuracy, problem words', () => {
    const at = (day: string, h: number) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime()
    const practice: Practice = {
      ...EMPTY_PRACTICE,
      blitz: {
        a: {
          runs: [
            { at: at('2026-10-19', 10), ms: 60_000, words: 20, errors: 2, wrong: ['wie', 'der'] },
            { at: at('2026-10-20', 10), ms: 45_000, words: 20, errors: 0, wrong: [] },
            { at: at('2026-10-12', 10), ms: 30_000, words: 20, errors: 0, wrong: [] }, // last week: not counted
          ],
          bestMs: 30_000,
        },
      },
      sounds: { a: { box: 3, seen: 4, right: 4, lastDay: '2026-10-20' }, f: { box: 1, seen: 2, right: 1, lastDay: '2026-10-20' } },
      soundRuns: [{ at: at('2026-10-20', 11), right: 8, total: 10 }],
      writing: { runs: [{ at: at('2026-10-21', 9), kind: 'capitals', right: 6, total: 8, mistakes: [{ prompt: 'DER HUND', given: 'der hund', answer: 'Der Hund' }] }], recent: [] },
      lern: { l: { runs: [{ at: at('2026-10-21', 10), mode: 'test', right: 4, total: 5, wrong: ['wie'] }], review: [], known: [] } },
    }
    const r = buildReport(progress, usage, 'week', now, 7, 'en', practice)
    expect(r.practice).toMatchObject({
      runs: { blitzlesen: 2, laute: 1, schreiben: 1, lernwoerter: 1 },
      blitz: { best: 45, first: 60, latest: 45, mistakesPerRun: 1 },
      sounds: { mastered: 1, total: 25 },
      writing: { capitals: 0.75 },
    })
    expect(r.practice?.problemWords[0]).toBe('wie')
    const text = reportText(r, en, 'Sam')
    expect(text).toContain('Reading and writing')
    expect(text).toContain('Fast reading: best 45 s; first 60 s, latest 45 s; 1 mistakes per read')
    expect(text).toContain('Which words get a capital? 75 %')
  })
})
