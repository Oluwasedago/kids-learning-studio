import { Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useStudio } from '@/app/studio'
import { sayText, useCanSpeak } from '@/audio/say'
import { useMuted } from '@/audio/useSpeaking'
import type { LernRun, WordList } from '@/data/types'
import { useT } from '@/i18n'
import { shuffleWords } from './blitz'
import { afterSession, orderWords, scoreRun, testTrend, type WordAnswer } from './lern'
import { compareTyped } from './writing'
import { ParentCheck, WordDiff } from './WritingScreen'

// Lernwörter: the week's spelling words. Hear a word (the device's German voice, or a parent reads it when
// there is none: "Elternmodus"), write it on paper or type it; a short sentence with a known word; a test.

type Mode = LernRun['mode']
const MODES: Mode[] = ['listen', 'sentence', 'test']
/** Sentences per session: a few, they take longer than single words. */
const SENTENCES = 4

export function LernScreen() {
  const t = useT()
  const T = t.practice.lern
  const { practice, updatePractice } = useStudio()
  const lists = practice.wordLists.filter((l) => l.kind === 'lern').sort((a, b) => b.createdAt - a.createdAt)
  const [listId, setListId] = useState(lists[0]?.id ?? '')
  const [typed, setTyped] = useState(false)
  const [session, setSession] = useState<{ mode: Mode; words: string[]; i: number; answers: WordAnswer[] } | null>(null)
  const [last, setLast] = useState<LernRun | null>(null)
  const list: WordList | undefined = lists.find((l) => l.id === listId) ?? lists[0]

  if (!list) return <p className="card">{T.noLists}</p>
  const state = practice.lern[list.id] ?? { runs: [], review: [], known: [] }

  const start = (mode: Mode) => {
    const known = list.words.filter((w) => state.known.includes(w))
    const words = mode === 'listen' ? orderWords(list.words, state.review) : mode === 'test' ? shuffleWords(list.words) : shuffleWords(known.length ? known : list.words).slice(0, SENTENCES)
    setSession({ mode, words, i: 0, answers: [] })
    setLast(null)
  }
  const answer = (word: string, right: boolean) => {
    if (!session) return
    const answers = [...session.answers, { word, right }]
    if (session.i + 1 < session.words.length) return setSession({ ...session, i: session.i + 1, answers })
    const run = scoreRun(session.mode, answers, Date.now())
    updatePractice((p) => {
      const cur = p.lern[list.id] ?? { runs: [], review: [], known: [] }
      const next = session.mode === 'sentence' ? { review: cur.review, known: cur.known } : afterSession(cur, answers)
      return { ...p, lern: { ...p.lern, [list.id]: { runs: [...cur.runs, run].slice(-200), ...next } } }
    })
    setLast(run)
    setSession(null)
  }

  if (session) {
    const word = session.words[session.i]
    return (
      <div className="card writing-card">
        <small className="practice-note">{`${session.i + 1} / ${session.words.length}`}</small>
        {session.mode === 'sentence' ? <SentenceItem key={session.i} word={word} onDone={(r) => answer(word, r)} /> : <WordItem key={session.i} word={word} typed={typed} onDone={(r) => answer(word, r)} />}
      </div>
    )
  }

  const trend = testTrend(state.runs)
  return (
    <>
      {lists.length > 1 && (
        <div className="segmented blitz-lists">
          {lists.map((l) => (
            <button key={l.id} className={l.id === list.id ? '' : 'secondary'} onClick={() => setListId(l.id)}>
              {l.title}
            </button>
          ))}
        </div>
      )}
      {last && (
        <p className="card practice-big" role="status">
          {T.done(last.right, last.total)}
        </p>
      )}
      <div className="practice-menu">
        {MODES.map((m) => (
          <button key={m} onClick={() => start(m)}>
            <b>{T.modes[m]}</b>
            <small>{m === 'listen' && state.review.length ? T.reviewFirst(state.review.length) : T.modeHelp[m]}</small>
          </button>
        ))}
      </div>
      <div className="segmented" role="group">
        <button className={typed ? 'secondary' : ''} onClick={() => setTyped(false)}>
          {t.practice.writing.paper}
        </button>
        <button className={typed ? '' : 'secondary'} onClick={() => setTyped(true)}>
          {t.practice.writing.typed}
        </button>
      </div>
      <p className="practice-note">{T.words(list.words.length)}</p>
      {trend.length > 1 && (
        <figure className="card blitz-history">
          <figcaption>{T.trend}</figcaption>
          <svg viewBox={`0 0 ${trend.length * 36} 124`} role="img" aria-label={trend.map((v) => `${v} %`).join(', ')}>
            {trend.map((v, i) => (
              <g key={i}>
                <rect x={i * 36} y={14 + 90 - Math.max(4, v * 0.9)} width={28} height={Math.max(4, v * 0.9)} rx={5} className="blitz-bar" />
                <text x={i * 36 + 14} y={120} textAnchor="middle" className="blitz-label">
                  {v}
                </text>
              </g>
            ))}
          </svg>
        </figure>
      )}
    </>
  )
}

/** Hear the word and write it. Without a German voice (or muted) a parent reads it and taps "Zeigen". */
function WordItem({ word, typed, onDone }: { word: string; typed: boolean; onDone: (right: boolean) => void }) {
  const t = useT()
  const T = t.practice.lern
  const canSpeak = useCanSpeak('de')
  const muted = useMuted()
  const voice = canSpeak && !muted
  const [shown, setShown] = useState(false)
  const [text, setText] = useState('')
  const [result, setResult] = useState<ReturnType<typeof compareTyped> | null>(null)
  return (
    <>
      {voice ? (
        <>
          <p className="practice-big">{T.listenWrite}</p>
          <button className="secondary sound-play big" onClick={() => sayText(word, 'de')}>
            <Volume2 /> {T.hear}
          </button>
        </>
      ) : (
        <p className="practice-note">{T.parentMode}</p>
      )}
      {typed ? (
        <>
          <input className="practice-input" value={text} onChange={(e) => setText(e.target.value)} disabled={result !== null} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label={t.practice.writing.typeHere} />
          {result === null ? (
            <button onClick={() => setResult(compareTyped(text, word))} disabled={!text.trim()}>
              {t.practice.writing.check}
            </button>
          ) : (
            <>
              <p className={result.ok ? 'practice-ok' : 'practice-bad'} role="status">
                {result.ok ? t.practice.right : t.practice.writing.almost}
              </p>
              {!result.ok && <WordDiff words={result.words} />}
              <button onClick={() => onDone(result.ok)}>{t.common.next}</button>
            </>
          )}
        </>
      ) : !shown ? (
        <button onClick={() => setShown(true)}>{t.practice.writing.show}</button>
      ) : (
        <>
          <p className="practice-huge writing-card-word">{word}</p>
          <ParentCheck onRight={() => onDone(true)} onWrong={() => onDone(false)} />
        </>
      )}
    </>
  )
}

/** A known word: the child writes a short sentence with it on paper; a parent ticks it. */
function SentenceItem({ word, onDone }: { word: string; onDone: (right: boolean) => void }) {
  const T = useT().practice.lern
  return (
    <>
      <p className="practice-huge writing-card-word">{word}</p>
      <p className="practice-big">{T.writeSentence}</p>
      <ParentCheck onRight={() => onDone(true)} onWrong={() => onDone(false)} />
    </>
  )
}
