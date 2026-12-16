import { describe, expect, it } from 'vitest'
import { afterSession, orderWords, scoreRun, testTrend } from './lern'

describe('Lernwörter', () => {
  it('asks the "noch üben" words first', () => {
    const out = orderWords(['Hund', 'Haus', 'Maus', 'Baum'], ['Maus', 'Baum'])
    expect(out.slice(0, 2).sort()).toEqual(['Baum', 'Maus'])
    expect(out.slice(2).sort()).toEqual(['Haus', 'Hund'])
  })
  it('scores a session', () => {
    expect(scoreRun('test', [{ word: 'Hund', right: true }, { word: 'Haus', right: false }], 5)).toEqual({ at: 5, mode: 'test', right: 1, total: 2, wrong: ['Haus'] })
  })
  it('keeps wrong words for next time and marks right ones as known', () => {
    const next = afterSession({ review: ['Maus', 'Hund'], known: ['Haus'] }, [
      { word: 'Maus', right: true },
      { word: 'Haus', right: false },
      { word: 'Baum', right: true },
    ])
    expect(next).toEqual({ review: ['Hund', 'Haus'], known: ['Maus', 'Baum'] })
  })
  it('shows the trend of the last tests in percent', () => {
    const run = (mode: 'test' | 'listen', right: number) => ({ at: 0, mode, right, total: 4, wrong: [] })
    expect(testTrend([run('test', 2), run('listen', 4), run('test', 3), run('test', 4)])).toEqual([50, 75, 100])
  })
})
