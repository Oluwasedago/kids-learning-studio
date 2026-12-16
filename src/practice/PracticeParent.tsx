import { Download } from 'lucide-react'
import { useState } from 'react'
import { useStudio } from '@/app/studio'
import { shareFile } from '@/data/backup'
import type { Practice, PracticePart } from '@/data/types'
import { useT } from '@/i18n'
import { Stepper } from '@/parent/Stepper'
import { isoDate } from '@/shared/date'
import { bestOf, problemWords } from './blitz'
import { ClipRecorder } from './ClipRecorder'
import { PARTS, practiceCsv, todayPlan } from './today'
import { WordListEditor } from './WordListEditor'
import { wordsToPractise } from './writing'
import './Practice.css'

// The parent screen's "Lesen und Schreiben" card: today's plan, word lists, sound clips, what needs practice,
// and the CSV export (counts only).

export function PracticeParent() {
  const t = useT()
  const T = t.practice.parent
  const { practice, updatePractice, today } = useStudio()
  const s = practice.settings
  const set = (change: Partial<Practice['settings']>) =>
    updatePractice((p) => {
      const settings = { ...p.settings, ...change }
      // A new number of allowed mistakes changes which runs count for the best time.
      const blitz = change.blitzAllowedErrors === undefined ? p.blitz : Object.fromEntries(Object.entries(p.blitz).map(([id, b]) => [id, { ...b, bestMs: bestOf(b.runs, settings.blitzAllowedErrors) }]))
      return { ...p, settings, blitz }
    })
  const setPart = (part: PracticePart, on: boolean) => set({ today: { ...s.today, [part]: on } })
  const plan = todayPlan(practice, today)
  const needs = [...problemWords(Object.values(practice.blitz).flatMap((b) => b.runs.slice(-30)), 10), ...wordsToPractise(practice.writing.runs.slice(-30), 10)]
  const [exported, setExported] = useState(false)
  const exportCsv = async () => {
    const ok = await shareFile(new File([practiceCsv(practice)], `practice-${isoDate(new Date())}.csv`, { type: 'text/csv' }))
    setExported(ok)
  }

  return (
    <div className="editor">
      <h4>{T.today}</h4>
      {PARTS.map((part) => (
        <div key={part} className="stepper-row">
          <span>
            {T.parts[part]} <small className="muted">(~{plan.items.find((i) => i.part === part)?.minutes ?? 0} min)</small>
          </span>
          <div className="segmented compact">
            <button className={s.today[part] ? '' : 'secondary'} onClick={() => setPart(part, true)}>
              {t.common.on}
            </button>
            <button className={s.today[part] ? 'secondary' : ''} onClick={() => setPart(part, false)}>
              {t.common.off}
            </button>
          </div>
        </div>
      ))}
      <Stepper label={T.dailyMinutes} value={s.dailyMinutes} min={10} max={45} step={5} unit="min" onChange={(n) => set({ dailyMinutes: n })} />
      <p className={plan.minutes > s.dailyMinutes ? 'practice-bad' : 'muted'}>{plan.minutes > s.dailyMinutes ? T.tooMuch(plan.minutes, s.dailyMinutes) : T.planned(plan.minutes)}</p>
      <p className="muted">{T.star}</p>

      <h4>{t.items.blitzlesen}</h4>
      <Stepper label={T.blitzPerDay} value={s.blitzPerDay} min={1} max={5} onChange={(n) => set({ blitzPerDay: n })} />
      <Stepper label={T.allowedErrors} value={s.blitzAllowedErrors} min={0} max={3} onChange={(n) => set({ blitzAllowedErrors: n })} />
      <WordListEditor kind="blitz" />

      <h4>{t.items.lernwoerter}</h4>
      <WordListEditor kind="lern" />

      <h4>{t.items.lautieren}</h4>
      <div className="stepper-row">
        <span>{T.set2}</span>
        <div className="segmented compact">
          <button className={s.soundsSet2 ? '' : 'secondary'} onClick={() => set({ soundsSet2: true })}>
            {t.common.on}
          </button>
          <button className={s.soundsSet2 ? 'secondary' : ''} onClick={() => set({ soundsSet2: false })}>
            {t.common.off}
          </button>
        </div>
      </div>
      <details>
        <summary>{T.clips(Object.keys(practice.clips).length)}</summary>
        <ClipRecorder />
      </details>

      <h4>{T.needsPractice}</h4>
      <p className={needs.length ? '' : 'muted'}>{needs.length ? needs.map((w) => w.word).join(', ') : T.nothingYet}</p>

      <button className="secondary" onClick={() => void exportCsv()}>
        <Download /> {T.csv}
      </button>
      <p className="muted">{exported ? T.csvDone : T.csvNote}</p>
    </div>
  )
}
