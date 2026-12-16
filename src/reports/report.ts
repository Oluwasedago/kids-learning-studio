import { SUBJECTS, type Subject } from '@/access/catalogue'
import type { Mistake, Practice, Progress, Score, Settings, Usage, WritingKind } from '@/data/types'
import type { Strings } from '@/i18n'
import type { Lang } from '@/i18n'
import { LADDERS, stageTags } from '@/lessons/ladder'
import { skillName } from '@/lessons/text'
import { activeSounds, TOP_BOX } from '@/practice/sounds'
import type { CsvModule } from '@/practice/today'
import { levelOf } from '@/progress/progress'
import { computeStreak } from '@/progress/streak'
import { areaKind } from '@/progress/usage'
import { addDays, isoDate, mondayOf } from '@/shared/date'

// Reports for parents: a day, a week (Monday–Sunday) or a month, built from what is saved on the device.
// Sent by email through the parent's own mail app (a mailto: link), so nothing goes through a server.
// Pure functions (tested in report.test.ts).

export type Period = Settings['report']['period']

export interface SubjectReport {
  subject: Subject
  missions: number
  /** Share right at the first try over the period's best daily scores (0-1), or null without results. */
  accuracy: number | null
  /** The skill being practised now. */
  skill: string
  stage: string
}

/** A skill the child got wrong often in the period, with examples of their wrong answers. */
export interface HelpItem {
  subject: Subject
  step: string
  skill: string
  stage: string
  right: number
  total: number
  examples: Mistake[]
}

/** Skills answered right less often than this, with at least HELP_MIN_TRIES tries, show as "needs help". */
export const HELP_BELOW = 0.7
export const HELP_MIN_TRIES = 4

/** The subject and ladder step of a step id, or null for an unknown id. */
function findStep(id: string): { subject: Subject; skill: string; stage: number } | null {
  for (const subject of SUBJECTS) {
    const s = LADDERS[subject].find((x) => x.id === id)
    if (s) return { subject, skill: s.skill, stage: s.stage }
  }
  return null
}

export interface Report {
  period: Period
  from: string
  to: string
  activeDays: number
  stars: number
  missions: number
  minutes: { learning: number; games: number; other: number; earnedUsed: number }
  subjects: SubjectReport[]
  /** The learning streak now and the longest so far (days in a row). */
  streak: { current: number; longest: number }
  /** Weakest skills first. */
  needsHelp: HelpItem[]
  /** Wrong answers in the period, newest first (at most 10). */
  mistakes: Mistake[]
  /** Reading and writing practice in the period; null when there was none (the report then looks as before). */
  practice: PracticeReport | null
}

export interface PracticeReport {
  runs: Record<CsvModule, number>
  /** Blitzlesen in seconds: best time, first and latest run of the period; mistakes per run. */
  blitz: { best: number | null; first: number | null; latest: number | null; mistakesPerRun: number | null }
  /** Letter sounds in the top box, out of the sounds practised. */
  sounds: { mastered: number; total: number }
  /** Richtig schreiben: share right (0-1) per exercise kind. */
  writing: Partial<Record<WritingKind, number>>
  /** The words read or written wrong most often (at most 10). */
  problemWords: string[]
}

/** The practice part of a report (Blitzlesen, sounds, writing, spelling words) for the days from `first` to `last`. */
export function practiceReport(p: Practice, first: string, last: string): PracticeReport | null {
  const inRange = (at: number) => {
    const d = isoDate(new Date(at))
    return d >= first && d <= last
  }
  const blitzRuns = Object.values(p.blitz).flatMap((b) => b.runs).filter((r) => inRange(r.at)).sort((a, b) => a.at - b.at)
  const soundRuns = p.soundRuns.filter((r) => inRange(r.at))
  const writingRuns = p.writing.runs.filter((r) => inRange(r.at))
  const lernRuns = Object.values(p.lern).flatMap((l) => l.runs).filter((r) => inRange(r.at))
  if (blitzRuns.length + soundRuns.length + writingRuns.length + lernRuns.length === 0) return null

  const sec = (ms: number) => Math.round(ms / 100) / 10
  const best = blitzRuns.filter((r) => r.errors <= p.settings.blitzAllowedErrors).reduce<number | null>((b, r) => (b === null || r.ms < b ? r.ms : b), null)
  const writing: Partial<Record<WritingKind, number>> = {}
  for (const kind of ['capitals', 'fix', 'stops', 'nounverb'] as const) {
    const runs = writingRuns.filter((r) => r.kind === kind)
    const total = runs.reduce((n, r) => n + r.total, 0)
    if (total > 0) writing[kind] = runs.reduce((n, r) => n + r.right, 0) / total
  }
  const counts = new Map<string, number>()
  const count = (w: string) => counts.set(w, (counts.get(w) ?? 0) + 1)
  blitzRuns.forEach((r) => r.wrong.forEach(count))
  lernRuns.forEach((r) => r.wrong.forEach(count))
  writingRuns.forEach((r) => r.mistakes.forEach((m) => m.answer.split(/\s+/).forEach((w, i) => w && m.given.split(/\s+/)[i] !== w && count(w.replace(/\.$/, '')))))
  const keys = activeSounds(p.settings.soundsSet2)
  return {
    runs: { blitzlesen: blitzRuns.length, laute: soundRuns.length, schreiben: writingRuns.length, lernwoerter: lernRuns.length },
    blitz: {
      best: best === null ? null : sec(best),
      first: blitzRuns.length ? sec(blitzRuns[0].ms) : null,
      latest: blitzRuns.length ? sec(blitzRuns[blitzRuns.length - 1].ms) : null,
      mistakesPerRun: blitzRuns.length ? Math.round((blitzRuns.reduce((n, r) => n + r.errors, 0) / blitzRuns.length) * 10) / 10 : null,
    },
    sounds: { mastered: keys.filter((k) => (p.sounds[k]?.box ?? -1) >= TOP_BOX).length, total: keys.length },
    writing,
    problemWords: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w]) => w),
  }
}

/** First and last day of the period containing `now` (week: Monday–Sunday). */
export function periodRange(period: Period, now: Date): { from: Date; to: Date } {
  if (period === 'day') return { from: now, to: now }
  if (period === 'week') {
    const from = mondayOf(now)
    return { from, to: addDays(from, 6) }
  }
  return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear(), now.getMonth() + 1, 0) }
}

export function buildReport(progress: Progress, usage: Usage, period: Period, now: Date, stageFor: number | ((s: Subject) => number), lang: Lang = 'en', practice?: Practice): Report {
  const stageOf = (s: Subject) => (typeof stageFor === 'number' ? stageFor : stageFor(s))
  const { from, to } = periodRange(period, now)
  const first = isoDate(from)
  const last = isoDate(to)
  const inRange = (day: string) => day >= first && day <= last
  const sum = (rec: Record<string, number>) => Object.entries(rec).reduce((n, [day, v]) => (inRange(day) ? n + v : n), 0)

  const seconds = { learning: 0, games: 0, other: 0 }
  const active = new Set<string>()
  for (const [day, areas] of Object.entries(usage.days)) {
    if (!inRange(day)) continue
    for (const [area, s] of Object.entries(areas)) {
      const kind = areaKind(area)
      if (kind === 'mission') seconds.learning += s
      else if (kind === 'game') seconds.games += s
      else seconds.other += s
      if (s > 0) active.add(day)
    }
  }
  for (const [day, n] of Object.entries(progress.stars)) if (inRange(day) && n > 0) active.add(day)

  const subjects = SUBJECTS.map((subject): SubjectReport => {
    let missions = 0
    let right = 0
    let total = 0
    for (const [day, done] of Object.entries(progress.missions)) if (inRange(day) && done.includes(subject)) missions++
    for (const [day, scores] of Object.entries(progress.scores)) {
      const s = inRange(day) ? scores[subject] : undefined
      if (s) {
        right += s.right
        total += s.total
      }
    }
    const step = LADDERS[subject][Math.min(levelOf(progress, subject, stageOf(subject)), LADDERS[subject].length - 1)]
    return { subject, missions, accuracy: total > 0 ? right / total : null, skill: skillName(step, lang), stage: stageTags(step.stage).cambridge }
  })

  // Skills that need help: answers per step over the period.
  const perStep = new Map<string, Score>()
  for (const [day, steps] of Object.entries(progress.attempts)) {
    if (!inRange(day)) continue
    for (const [step, s] of Object.entries(steps)) {
      const sum = perStep.get(step) ?? { right: 0, total: 0 }
      perStep.set(step, { right: sum.right + s.right, total: sum.total + s.total })
    }
  }
  const mistakes = progress.mistakes.filter((m) => inRange(m.day)).reverse()
  const needsHelp: HelpItem[] = []
  for (const [step, s] of perStep) {
    const info = findStep(step)
    if (!info || s.total < HELP_MIN_TRIES || s.right / s.total >= HELP_BELOW) continue
    needsHelp.push({ subject: info.subject, step, skill: skillName({ id: step, skill: info.skill }, lang), stage: stageTags(info.stage).cambridge, ...s, examples: mistakes.filter((m) => m.step === step).slice(0, 3) })
  }
  needsHelp.sort((a, b) => a.right / a.total - b.right / b.total)

  const minutes = (s: number) => Math.round(s / 60)
  return {
    period,
    from: first,
    to: last,
    activeDays: active.size,
    stars: sum(progress.stars),
    missions: Object.entries(progress.missions).reduce((n, [day, done]) => (inRange(day) ? n + done.length : n), 0),
    minutes: { learning: minutes(seconds.learning), games: minutes(seconds.games), other: minutes(seconds.other), earnedUsed: minutes(sum(usage.earnedUsed)) },
    subjects,
    streak: (({ current, longest }) => ({ current, longest }))(computeStreak(progress.stars, now)),
    needsHelp,
    mistakes: mistakes.slice(0, 10),
    practice: practice ? practiceReport(practice, first, last) : null,
  }
}

/** The report as plain text for an email. */
export function reportText(r: Report, t: Strings, childName: string): string {
  const lines = [
    t.reports.emailTitle(childName, t.reports.periods[r.period], r.from === r.to ? r.from : `${r.from} – ${r.to}`),
    '',
    t.reports.activeDays(r.activeDays),
    t.reports.starsLine(r.stars, r.missions),
    t.reports.streakLine(r.streak.current, r.streak.longest),
    t.reports.minutesLine(r.minutes.learning, r.minutes.games, r.minutes.earnedUsed),
    '',
    t.reports.bySubject,
    ...r.subjects.map((s) => `- ${t.items[s.subject]}: ${t.reports.subjectLine(s.missions, s.accuracy === null ? null : Math.round(s.accuracy * 100), s.skill, s.stage)}`),
    '',
    r.needsHelp.length === 0 ? t.reports.noHelpNeeded : t.reports.needsHelp,
    ...r.needsHelp.flatMap((h) => [
      `- ${t.items[h.subject]}: ${h.skill} (${t.reports.rightOf(h.right, h.total)})`,
      ...h.examples.map((m) => `    ${t.reports.mistakeLine(m.prompt, m.given, m.answer)}`),
    ]),
    '',
    ...(r.practice ? [...practiceLines(r.practice, t), ''] : []),
    t.reports.footer,
  ]
  return lines.join('\n')
}

/** The practice section of the email (and of the report on the parent screen): a title, then "- " lines. */
export function practiceLines(p: PracticeReport, t: Strings): string[] {
  const P = t.practice.report
  const kinds = Object.entries(p.writing) as [WritingKind, number][]
  return [
    P.title,
    `- ${P.runs(p.runs.blitzlesen, p.runs.laute, p.runs.schreiben, p.runs.lernwoerter)}`,
    ...(p.runs.blitzlesen ? [`- ${P.blitz(p.blitz.best, p.blitz.first, p.blitz.latest, p.blitz.mistakesPerRun)}`] : []),
    `- ${P.sounds(p.sounds.mastered, p.sounds.total)}`,
    ...(kinds.length ? [`- ${P.writing}: ${kinds.map(([k, v]) => `${t.practice.writing.kinds[k]} ${Math.round(v * 100)} %`).join(', ')}`] : []),
    ...(p.problemWords.length ? [`- ${P.problemWords}: ${p.problemWords.join(', ')}`] : []),
  ]
}

/** A mailto: link that opens the parent's own mail app with the report filled in. */
export function mailtoUrl(to: string, subject: string, body: string): string {
  // The @ stays as it is: some mail apps do not decode %40 in the address.
  return `mailto:${encodeURIComponent(to).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
