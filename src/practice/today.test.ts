import { describe, expect, it } from 'vitest'
import { EMPTY_PRACTICE, EMPTY_PROGRESS, type Practice } from '@/data/types'
import { awardPracticeStar } from '@/progress/progress'
import { practiceCsv, todayPlan } from './today'

const at = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime()
const day = '2026-12-16'

describe('Heute card', () => {
  it('lists the parts that are switched on, with their minutes', () => {
    const plan = todayPlan(EMPTY_PRACTICE, day)
    expect(plan.items.map((i) => i.part)).toEqual(['blitz', 'sounds', 'writing', 'lern'])
    expect(plan.minutes).toBe(19)
    expect(plan.allDone).toBe(false)
    const off: Practice = { ...EMPTY_PRACTICE, settings: { ...EMPTY_PRACTICE.settings, today: { blitz: true, sounds: false, writing: false, lern: false } } }
    expect(todayPlan(off, day).items).toHaveLength(1)
  })
  it('is done when every part that is on was practised today', () => {
    const blitzRun = { at: at(day), ms: 30_000, words: 10, errors: 0, wrong: [] }
    const p: Practice = {
      ...EMPTY_PRACTICE,
      blitz: { a: { runs: [blitzRun, blitzRun, { ...blitzRun, at: at('2026-12-15') }], bestMs: 30_000 }, b: { runs: [blitzRun], bestMs: null } },
      soundRuns: [{ at: at(day), right: 8, total: 10 }],
      writing: { runs: [{ at: at(day), kind: 'capitals', right: 7, total: 8, mistakes: [] }], recent: [] },
      lern: { l: { runs: [{ at: at(day), mode: 'test', right: 5, total: 6, wrong: ['Haus'] }], review: [], known: [] } },
    }
    const plan = todayPlan(p, day)
    expect(plan.items[0].count).toEqual({ done: 3, target: 3 })
    expect(plan.allDone).toBe(true)
    expect(todayPlan(p, '2026-12-17').allDone).toBe(false)
  })
  it('gives the practice star once a day and changes nothing else', () => {
    const p = { ...EMPTY_PROGRESS, stars: { [day]: 2 }, levels: { maths: 4 } }
    const once = awardPracticeStar(p, day)
    expect(once.stars[day]).toBe(3)
    expect(once.levels).toEqual({ maths: 4 })
    expect(awardPracticeStar(once, day)).toBe(once)
    expect(awardPracticeStar({ ...p, practiceStars: undefined }, '2026-12-17').stars['2026-12-17']).toBe(1)
  })
  it('exports counts as CSV, oldest first, without words', () => {
    const p: Practice = {
      ...EMPTY_PRACTICE,
      blitz: { a: { runs: [{ at: at(day, 11), ms: 31_250, words: 20, errors: 1, wrong: ['wie'] }], bestMs: null } },
      soundRuns: [{ at: at(day, 9), right: 8, total: 10 }],
    }
    expect(practiceCsv(p)).toBe(`date,module,seconds,errors,total,right\n${day},laute,,2,10,8\n${day},blitzlesen,31.3,1,20,19\n`)
    expect(practiceCsv(p)).not.toContain('wie')
  })
})
