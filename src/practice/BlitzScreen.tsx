import { useEffect, useRef, useState } from 'react'
import { useStudio } from '@/app/studio'
import { sayText } from '@/audio/say'
import type { BlitzRun, WordList } from '@/data/types'
import { useT } from '@/i18n'
import { Emoji } from '@/shared/Emoji'
import { useLongPress } from '@/shared/useLongPress'
import { isNewBest, problemWords, shuffleWords, STARTER_WORDS, summariseRun, todayDots } from './blitz'
import './Blitz.css'

// Blitzlesen: the child reads the whole list aloud as fast as possible; a parent taps the words read wrong and
// stops the time. The best time without (too many) mistakes is the "Pokal".

const STARTER_ID = 'starter'

/** The lists to choose from: the parent's newest first, then the built-in starter list. */
function useBlitzLists(): WordList[] {
  const t = useT()
  const { practice } = useStudio()
  const own = practice.wordLists.filter((l) => l.kind === 'blitz').sort((a, b) => b.createdAt - a.createdAt)
  return [...own, { id: STARTER_ID, kind: 'blitz', title: t.practice.blitz.starterTitle, words: STARTER_WORDS, createdAt: 0 }]
}

const secs = (ms: number) => (Math.round(ms / 100) / 10).toLocaleString('de-DE', { minimumFractionDigits: 1 })

type Phase = { name: 'pick' } | { name: 'run'; order: string[]; start: number; wrong: string[] } | { name: 'result'; run: BlitzRun; best: boolean }

export function BlitzScreen() {
  const t = useT()
  const T = t.practice.blitz
  const { practice, updatePractice, today } = useStudio()
  const lists = useBlitzLists()
  const [listId, setListId] = useState(lists[0].id)
  const list = lists.find((l) => l.id === listId) ?? lists[0]
  const [phase, setPhase] = useState<Phase>({ name: 'pick' })
  const record = practice.blitz[list.id] ?? { runs: [], bestMs: null }
  const dots = todayDots(record.runs, today, practice.settings.blitzPerDay)

  const start = () => setPhase({ name: 'run', order: shuffleWords(list.words), start: performance.now(), wrong: [] })
  const finish = (order: string[], startedAt: number, wrong: string[]) => {
    const run: BlitzRun = { at: Date.now(), ms: Math.round(performance.now() - startedAt), words: order.length, errors: wrong.length, wrong }
    const best = isNewBest(run, record.bestMs, practice.settings.blitzAllowedErrors)
    updatePractice((p) => {
      const r = p.blitz[list.id] ?? { runs: [], bestMs: null }
      return { ...p, blitz: { ...p.blitz, [list.id]: { runs: [...r.runs, run].slice(-200), bestMs: best ? run.ms : r.bestMs } } }
    })
    setPhase({ name: 'result', run, best })
  }

  if (phase.name === 'run') return <Run order={phase.order} startedAt={phase.start} onDone={(wrong) => finish(phase.order, phase.start, wrong)} />

  return (
    <>
      {lists.length > 1 && (
        <div className="segmented blitz-lists">
          {lists.map((l) => (
            <button key={l.id} className={l.id === list.id ? '' : 'secondary'} onClick={() => (setListId(l.id), setPhase({ name: 'pick' }))}>
              {l.title}
            </button>
          ))}
        </div>
      )}
      {lists.length === 1 && <p className="practice-note">{T.noLists}</p>}

      {phase.name === 'result' && <Result run={phase.run} best={phase.best} />}

      <div className="card blitz-status">
        <div className="practice-row" aria-label={T.todayLabel(dots.filter(Boolean).length, dots.length)}>
          <b>{T.today}</b>
          {dots.map((d, i) => (
            <span key={i} className={`blitz-dot ${d ? 'done' : ''}`} />
          ))}
        </div>
        <div className="practice-row">
          <Emoji name="trophy" size={40} />
          <b className="practice-big">{record.bestMs === null ? '–' : `${secs(record.bestMs)} s`}</b>
          <span className="practice-note">{T.best}</span>
        </div>
        <button className="blitz-go" onClick={start}>
          {phase.name === 'result' ? T.again : T.go} ({list.words.length} {T.words})
        </button>
      </div>
      {record.runs.length > 0 && <History runs={record.runs.slice(-10)} />}
      {record.runs.length > 0 && <ProblemWords runs={record.runs} />}
    </>
  )
}

/** The running stopwatch and the word grid. Tap = read wrong (tap again to undo), hold = read the word aloud. */
function Run({ order, startedAt, onDone }: { order: string[]; startedAt: number; onDone: (wrong: string[]) => void }) {
  const T = useT().practice.blitz
  const [wrong, setWrong] = useState<string[]>([])
  const [ms, setMs] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    timer.current = setInterval(() => setMs(performance.now() - startedAt), 100)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [startedAt])
  const toggle = (w: string) => setWrong((cur) => (cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]))
  return (
    <>
      <div className="card blitz-clock">
        <b className="practice-big" aria-live="off">
          {secs(ms)} s
        </b>
        <button onClick={() => onDone(wrong)}>{T.done}</button>
      </div>
      <p className="practice-note">{T.howToMark}</p>
      <div className="blitz-grid">
        {order.map((w) => (
          <WordChip key={w} word={w} wrong={wrong.includes(w)} onTap={() => toggle(w)} />
        ))}
      </div>
    </>
  )
}

function WordChip({ word, wrong, onTap }: { word: string; wrong: boolean; onTap: () => void }) {
  const T = useT().practice.blitz
  // Holding a word reads it aloud as help (silent when muted or without a German voice).
  const press = useLongPress(onTap, () => sayText(word, 'de'), 600)
  return (
    <button className={`blitz-word ${wrong ? 'wrong' : ''}`} aria-pressed={wrong} aria-label={wrong ? T.markedWrong(word) : word} {...press}>
      {word}
    </button>
  )
}

function Result({ run, best }: { run: BlitzRun; best: boolean }) {
  const T = useT().practice.blitz
  const s = summariseRun(run)
  return (
    <div className={`card blitz-result ${best ? 'best' : ''}`} role="status">
      {best && (
        <p className="practice-big">
          <Emoji name="trophy" size={48} /> {T.newBest}
        </p>
      )}
      <p className="practice-big">{secs(run.ms)} s</p>
      <p>{T.mistakes(s.errors)}</p>
      {run.wrong.length > 0 && <p className="practice-note">{run.wrong.join(' · ')}</p>}
    </div>
  )
}

/** The last runs as bars (plain SVG): height = time; a red dot on top when there were mistakes. */
function History({ runs }: { runs: BlitzRun[] }) {
  const T = useT().practice.blitz
  const max = Math.max(...runs.map((r) => r.ms))
  const w = 28
  const h = 90
  return (
    <figure className="card blitz-history">
      <figcaption>{T.history}</figcaption>
      <svg viewBox={`0 0 ${runs.length * (w + 8)} ${h + 34}`} role="img" aria-label={runs.map((r) => `${secs(r.ms)} s`).join(', ')}>
        {runs.map((r, i) => {
          const bh = Math.max(4, (r.ms / max) * h)
          const x = i * (w + 8)
          return (
            <g key={r.at}>
              <rect x={x} y={14 + h - bh} width={w} height={bh} rx={5} className="blitz-bar" />
              {r.errors > 0 && <circle cx={x + w / 2} cy={14 + h - bh - 7} r={5} className="blitz-err" />}
              <text x={x + w / 2} y={h + 30} textAnchor="middle" className="blitz-label">
                {Math.round(r.ms / 1000)}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

function ProblemWords({ runs }: { runs: BlitzRun[] }) {
  const T = useT().practice.blitz
  const words = problemWords(runs.slice(-30), 6)
  if (words.length === 0) return null
  return (
    <p className="practice-note">
      {T.practiseThese} <b>{words.map((w) => w.word).join(', ')}</b>
    </p>
  )
}
