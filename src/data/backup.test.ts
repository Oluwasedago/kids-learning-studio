import { describe, expect, it } from 'vitest'
import { BACKUP_APP, BackupError, backupDue, parseBackup } from './backup'
import { withDefaults } from './localDoc'
import { DEFAULT_SETTINGS, EMPTY_PRACTICE, type Practice } from './types'

const settings = { ...DEFAULT_SETTINGS, setupDone: true, updatedAt: 5 }
const file = (over: object = {}) => JSON.stringify({ app: BACKUP_APP, format: 1, exportedAt: '2026-10-19T10:00:00Z', data: { settings, progress: { stars: {}, updatedAt: 1 } }, ...over })
const reason = (text: string) => {
  try {
    parseBackup(text)
    return 'ok'
  } catch (e) {
    return e instanceof BackupError ? e.message : 'other'
  }
}

describe('backup', () => {
  it('reads a good file and drops unknown keys', () => {
    const b = parseBackup(file({ data: { settings, progress: { updatedAt: 1 }, evil: { x: 1 } } }))
    expect(Object.keys(b.data).sort()).toEqual(['progress', 'settings'])
  })
  it('explains what is wrong with a bad file', () => {
    expect(reason('not json')).toBe('not-json')
    expect(reason(JSON.stringify({ app: 'something-else' }))).toBe('not-ours')
    expect(reason(file({ format: 99 }))).toBe('too-new')
    expect(reason(file({ data: {} }))).toBe('empty')
  })
  it('reminds when no backup was made, or the last one is too old; never in the demo', () => {
    const now = new Date(2026, 9, 19)
    expect(backupDue(settings, now)).toBe(true)
    expect(backupDue({ ...settings, backup: { lastAt: now.getTime() - 2 * 86_400_000, remindDays: 7 } }, now)).toBe(false)
    expect(backupDue({ ...settings, backup: { lastAt: now.getTime() - 8 * 86_400_000, remindDays: 7 } }, now)).toBe(true)
    expect(backupDue({ ...settings, demo: true }, now)).toBe(false)
    expect(backupDue({ ...settings, setupDone: false }, now)).toBe(false)
  })

  it('keeps the practice (word lists, runs, recorded clips) through backup and restore', () => {
    const practice: Practice = {
      ...EMPTY_PRACTICE,
      wordLists: [{ id: 'w1', kind: 'blitz', title: 'Woche 1', words: ['der', 'die'], createdAt: 1 }],
      blitz: { w1: { runs: [{ at: 2, ms: 9000, words: 2, errors: 0, wrong: [] }], bestMs: 9000 } },
      clips: { f: 'data:audio/webm;base64,AAAA' },
      updatedAt: 3,
    }
    const b = parseBackup(file({ data: { settings, progress: { updatedAt: 1 }, practice } }))
    expect(b.data.practice).toEqual(practice)
    expect(JSON.parse(JSON.stringify(b)).data.practice.clips.f).toBe('data:audio/webm;base64,AAAA')
  })
  it('restores an older backup without practice: the practice starts empty', () => {
    const b = parseBackup(file())
    expect(b.data.practice).toBeUndefined()
    // What useLocalDoc does with a missing document, and with one saved before a setting existed.
    expect(withDefaults(EMPTY_PRACTICE, b.data.practice as Partial<Practice> | undefined)).toEqual(EMPTY_PRACTICE)
    const old = { ...EMPTY_PRACTICE, settings: { blitzPerDay: 2 } } as unknown as Partial<Practice>
    expect(withDefaults(EMPTY_PRACTICE, old).settings).toEqual({ ...EMPTY_PRACTICE.settings, blitzPerDay: 2 })
  })
})
