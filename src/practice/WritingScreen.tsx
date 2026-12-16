import { useState } from 'react'
import { useStudio } from '@/app/studio'
import type { WritingKind, WritingRun } from '@/data/types'
import { useT } from '@/i18n'
import type { Sentence } from './sentences'
import { checkCapitals, type ChipResult, compareTyped, makeRound, type NounVerb, rememberRecent, type Round, runTogether, shouted, stopPositions } from './writing'
import './Writing.css'

// Richtig schreiben: four exercises in rounds (capitals, write it right, where does the sentence end, noun or
// verb). No timers. Each finished round is saved with its mistakes for the parents.

type Mistake = WritingRun['mistakes'][number]
type Outcome = { right: boolean; mistake?: Mistake }

const KINDS: WritingKind[] = ['capitals', 'fix', 'stops', 'nounverb']

export function WritingScreen() {
  const t = useT()
  const T = t.practice.writing
  const { practice, updatePractice } = useStudio()
  const [round, setRound] = useState<Round | null>(null)
  const [i, setI] = useState(0)
  const [outcomes, setOutcomes] = useState<Outcome[]>([])
  const [typed, setTyped] = useState(false)
  const [last, setLast] = useState<{ right: number; total: number } | null>(null)

  const start = (kind: WritingKind) => {
    setRound(makeRound(kind, Math.random, practice.writing.recent))
    setI(0)
    setOutcomes([])
    setLast(null)
  }
  const total = round ? (round.kind === 'stops' ? round.passages.length : round.kind === 'nounverb' ? round.words.length : round.sentences.length) : 0
  const next = (o: Outcome) => {
    if (!round) return
    const all = [...outcomes, o]
    if (i + 1 < total) {
      setOutcomes(all)
      return setI(i + 1)
    }
    const run: WritingRun = { at: Date.now(), kind: round.kind, right: all.filter((x) => x.right).length, total: all.length, mistakes: all.flatMap((x) => (x.mistake ? [x.mistake] : [])) }
    updatePractice((p) => ({ ...p, writing: { runs: [...p.writing.runs, run].slice(-300), recent: rememberRecent(p.writing.recent, round.keys) } }))
    setLast({ right: run.right, total: run.total })
    setRound(null)
  }

  if (round) {
    const progress = <small className="practice-note">{`${i + 1} / ${total}`}</small>
    const key = `${round.kind}-${i}`
    return (
      <div className="card writing-card">
        {progress}
        {round.kind === 'capitals' && <Capitals key={key} sentence={round.sentences[i]} onDone={next} />}
        {round.kind === 'fix' && <Fix key={key} sentence={round.sentences[i]} typed={typed} onDone={next} />}
        {round.kind === 'stops' && <Stops key={key} sentences={round.passages[i]} onDone={next} />}
        {round.kind === 'nounverb' && <NounOrVerb key={key} item={round.words[i]} onDone={next} />}
      </div>
    )
  }

  return (
    <>
      {last && (
        <p className="card practice-big" role="status">
          {T.roundDone(last.right, last.total)}
        </p>
      )}
      <div className="practice-menu">
        {KINDS.map((k) => (
          <button key={k} onClick={() => start(k)}>
            <b>{T.kinds[k]}</b>
            <small>{T.kindHelp[k]}</small>
          </button>
        ))}
      </div>
      <div className="segmented" role="group" aria-label={T.fixMode}>
        <button className={typed ? 'secondary' : ''} onClick={() => setTyped(false)}>
          {T.paper}
        </button>
        <button className={typed ? '' : 'secondary'} onClick={() => setTyped(true)}>
          {T.typed}
        </button>
      </div>
      <p className="practice-note">{T.rules}</p>
    </>
  )
}

/** As the child marked it: the tapped words with a capital, the others lowercase. */
const asMarked = (s: Sentence, selected: number[]) => s.tokens.map((tk, i) => (selected.includes(i) ? tk.word.charAt(0).toLocaleUpperCase('de') + tk.word.slice(1) : tk.word.toLocaleLowerCase('de'))).join(' ')
const withoutStop = (s: Sentence) => s.text.slice(0, -1)

/** "Welche Wörter schreibt man groß?": tap the words that need a capital. Two tries, then the right words show. */
function Capitals({ sentence, onDone }: { sentence: Sentence; onDone: (o: Outcome) => void }) {
  const t = useT()
  const T = t.practice.writing
  const [selected, setSelected] = useState<number[]>([])
  const [tries, setTries] = useState(0)
  const [chips, setChips] = useState<ChipResult[] | null>(null)
  const [ok, setOk] = useState(false)
  const words = shouted(sentence).split(' ')
  const finished = ok || tries >= 2
  const check = () => {
    const r = checkCapitals(selected, sentence.tokens)
    setChips(r.chips)
    setTries(tries + 1)
    setOk(r.ok)
  }
  const toggle = (i: number) => {
    if (finished) return
    setChips(null)
    setSelected((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))
  }
  return (
    <>
      <p className="practice-big">{T.tapCapitals}</p>
      <div className="writing-chips">
        {words.map((w, i) => {
          const c = chips?.[i]
          const cls = c === 'right' ? 'right' : c === 'wrong' ? 'wrong' : ''
          return (
            <button key={i} className={`writing-chip ${selected.includes(i) ? 'picked' : ''} ${cls}`} aria-pressed={selected.includes(i)} onClick={() => toggle(i)}>
              {w}
            </button>
          )
        })}
      </div>
      {!finished && (
        <button onClick={check} disabled={selected.length === 0}>
          {chips ? T.tryAgain : T.check}
        </button>
      )}
      {finished && (
        <>
          <p className={ok ? 'practice-ok' : 'practice-bad'} role="status">
            {ok ? T.right : T.showRight}
          </p>
          {!ok && <p className="practice-big">{sentence.text}</p>}
          <button onClick={() => onDone(ok ? { right: true } : { right: false, mistake: { prompt: shouted(sentence), given: asMarked(sentence, selected), answer: withoutStop(sentence) } })}>{t.common.next}</button>
        </>
      )}
    </>
  )
}

/** "Schreibe richtig": the sentence in capitals; written on paper (a parent checks) or typed (checked here). */
function Fix({ sentence, typed, onDone }: { sentence: Sentence; typed: boolean; onDone: (o: Outcome) => void }) {
  const t = useT()
  const T = t.practice.writing
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [result, setResult] = useState<ReturnType<typeof compareTyped> | null>(null)
  const prompt = shouted(sentence)
  return (
    <>
      <p className="practice-note">{typed ? T.fixTyped : T.fixPaper}</p>
      <p className="practice-big writing-shout">{prompt}</p>
      {typed ? (
        <>
          <input className="practice-input" value={text} onChange={(e) => setText(e.target.value)} disabled={result !== null} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label={T.typeHere} />
          {result === null ? (
            <button onClick={() => setResult(compareTyped(text, sentence.text))} disabled={!text.trim()}>
              {T.check}
            </button>
          ) : (
            <>
              <p className={result.ok ? 'practice-ok' : 'practice-bad'} role="status">
                {result.ok ? T.right : T.almost}
              </p>
              {!result.ok && <WordDiff words={result.words} />}
              <button onClick={() => onDone(result.ok ? { right: true } : { right: false, mistake: { prompt, given: text.trim(), answer: sentence.text } })}>{t.common.next}</button>
            </>
          )}
        </>
      ) : !shown ? (
        <button onClick={() => setShown(true)}>{T.show}</button>
      ) : (
        <>
          <p className="practice-big">{sentence.text}</p>
          <ParentCheck onRight={() => onDone({ right: true })} onWrong={() => onDone({ right: false, mistake: { prompt, given: T.onPaper, answer: sentence.text } })} />
        </>
      )}
    </>
  )
}

/** Typed words: wrong ones red with the right form under them. */
export function WordDiff({ words }: { words: { expected: string; given: string; ok: boolean }[] }) {
  return (
    <p className="practice-words practice-big">
      {words.map((w, i) => (
        <span key={i} className={w.ok ? '' : 'writing-wrong'}>
          {w.given || '…'}
          {!w.ok && <small className="writing-should">{w.expected || '–'}</small>}
        </span>
      ))}
    </p>
  )
}

export function ParentCheck({ onRight, onWrong }: { onRight: () => void; onWrong: () => void }) {
  const T = useT().practice
  return (
    <>
      <div className="practice-row">
        <button onClick={onRight}>{T.right}</button>
        <button className="secondary" onClick={onWrong}>
          {T.practiseMore}
        </button>
      </div>
      <p className="practice-note">{T.parentChecks}</p>
    </>
  )
}

/** "Wo endet der Satz?": tap the gaps where a full stop belongs. */
function Stops({ sentences, onDone }: { sentences: Sentence[]; onDone: (o: Outcome) => void }) {
  const t = useT()
  const T = t.practice.writing
  const words = runTogether(sentences)
  const need = stopPositions(sentences)
  const [gaps, setGaps] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const ok = checked && gaps.length === need.length && need.every((g) => gaps.includes(g))
  const show = (i: number) => {
    const w = words[i]
    // After a tapped gap the next word starts with a capital, as in a new sentence.
    return gaps.includes(i - 1) ? w.charAt(0).toLocaleUpperCase('de') + w.slice(1) : w
  }
  const toggle = (i: number) => !checked && setGaps((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))
  const given = words.map((_, i) => show(i) + (gaps.includes(i) ? '.' : '')).join(' ')
  return (
    <>
      <p className="practice-big">{T.whereStops}</p>
      <p className="writing-passage">
        {words.map((w, i) => (
          <span key={i}>
            <span className="writing-word">{show(i)}</span>
            {i < words.length - 1 ? (
              <button className={`writing-gap ${gaps.includes(i) ? 'on' : ''} ${checked && gaps.includes(i) !== need.includes(i) ? 'wrong' : ''}`} onClick={() => toggle(i)} aria-pressed={gaps.includes(i)} aria-label={T.gapAfter(w)}>
                {gaps.includes(i) ? '.' : ''}
              </button>
            ) : (
              <span className="writing-word">.</span>
            )}
          </span>
        ))}
      </p>
      {!checked ? (
        <button onClick={() => setChecked(true)}>{T.check}</button>
      ) : (
        <>
          <p className={ok ? 'practice-ok' : 'practice-bad'} role="status">
            {ok ? T.right : T.showRight}
          </p>
          {!ok && <p className="practice-big">{sentences.map((s) => s.text).join(' ')}</p>}
          <button onClick={() => onDone(ok ? { right: true } : { right: false, mistake: { prompt: words.join(' '), given: `${given}.`, answer: sentences.map((s) => s.text).join(' ') } })}>{t.common.next}</button>
        </>
      )}
    </>
  )
}

/** "Nomen oder Verb?": a word card and two boxes; after the answer the word shows with its right capital. */
function NounOrVerb({ item, onDone }: { item: NounVerb; onDone: (o: Outcome) => void }) {
  const t = useT()
  const T = t.practice.writing
  const [picked, setPicked] = useState<'noun' | 'verb' | null>(null)
  const [help, setHelp] = useState(false)
  const shown = item.word.toLocaleLowerCase('de')
  const right = picked !== null && (picked === 'noun') === item.noun
  const answer = item.noun ? `${item.article} ${item.word}` : `ich ${item.word} (${item.infinitive})`
  return (
    <>
      <p className="practice-big">{T.nounOrVerb}</p>
      <p className="practice-huge writing-card-word">{picked ? (item.noun ? item.word : shown) : shown}</p>
      <div className="practice-choices">
        {(['noun', 'verb'] as const).map((k) => (
          <button key={k} className={`practice-choice ${picked === k ? (right ? 'right' : 'wrong') : ''}`} disabled={picked !== null} onClick={() => setPicked(k)}>
            {T.box[k]}
          </button>
        ))}
      </div>
      {picked === null ? (
        <button className="secondary" onClick={() => setHelp(!help)} aria-expanded={help}>
          {T.help}
        </button>
      ) : (
        <>
          <p className={right ? 'practice-ok' : 'practice-bad'} role="status">
            {right ? T.right : T.wrongBox} <b>{answer}</b>
          </p>
          <button onClick={() => onDone(right ? { right: true } : { right: false, mistake: { prompt: shown, given: `${shown} (${T.box[picked]})`, answer: item.word } })}>{t.common.next}</button>
        </>
      )}
      {help && picked === null && (
        <div className="practice-note writing-help">
          <p>{T.helpNoun}</p>
          <p>{T.helpVerb}</p>
        </div>
      )}
    </>
  )
}
