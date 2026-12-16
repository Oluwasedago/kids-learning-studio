import { Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { useStudio } from '@/app/studio'
import { useMuted } from '@/audio/useSpeaking'
import { useT } from '@/i18n'
import { useClipPlayer } from './useClipPlayer'
import { activeSounds, answerCard, cardState, dueCards, letterChoices, soundByKey } from './sounds'
import './Sounds.css'

// Laute lernen: the letter and its SOUND. Never read by the speech voice (it says letter names); a parent's
// recorded clip plays instead, and the written hint says "so, not so".

type Mode = 'say' | 'pick'
type Phase = { name: 'grid' } | { name: 'session'; mode: Mode; keys: string[]; i: number; right: number } | { name: 'done'; right: number; total: number }

export function SoundsScreen() {
  const t = useT()
  const T = t.practice.sounds
  const { practice, updatePractice, today } = useStudio()
  const [phase, setPhase] = useState<Phase>({ name: 'grid' })
  const keys = activeSounds(practice.settings.soundsSet2)
  const withClip = keys.filter((k) => practice.clips[k])
  const noClip = keys.length - withClip.length

  const startSession = (mode: Mode) => {
    const pool = mode === 'pick' ? withClip : keys
    let due = dueCards(practice.sounds, pool, today)
    // "Welcher Buchstabe?" with nothing due: practise the sounds that have a clip anyway.
    if (due.length === 0 && mode === 'pick') due = dueCards({}, pool, today)
    if (due.length) setPhase({ name: 'session', mode, keys: due, i: 0, right: 0 })
  }
  const answer = (key: string, right: boolean) => {
    if (phase.name !== 'session') return
    updatePractice((p) => ({ ...p, sounds: { ...p.sounds, [key]: answerCard(p.sounds[key], right, today) } }))
    const r = phase.right + (right ? 1 : 0)
    if (phase.i + 1 < phase.keys.length) return setPhase({ ...phase, i: phase.i + 1, right: r })
    updatePractice((p) => ({ ...p, soundRuns: [...p.soundRuns, { at: Date.now(), right: r, total: phase.keys.length }].slice(-500) }))
    setPhase({ name: 'done', right: r, total: phase.keys.length })
  }

  if (phase.name === 'session') {
    const key = phase.keys[phase.i]
    const progress = `${phase.i + 1} / ${phase.keys.length}`
    return phase.mode === 'say' ? (
      <SayCard key={key} soundKey={key} progress={progress} onAnswer={(r) => answer(key, r)} />
    ) : (
      <PickCard key={key} soundKey={key} progress={progress} onAnswer={(r) => answer(key, r)} />
    )
  }

  const due = dueCards(practice.sounds, keys, today).length
  return (
    <>
      {phase.name === 'done' && (
        <p className="card practice-big" role="status">
          {T.sessionDone(phase.right, phase.total)}
        </p>
      )}
      <div className="practice-menu">
        <button onClick={() => startSession('say')} disabled={due === 0}>
          <b>{T.sayMode}</b>
          <small>{due === 0 ? T.nothingDue : T.sayHelp(due)}</small>
        </button>
        <button onClick={() => startSession('pick')} disabled={withClip.length === 0}>
          <b>{T.pickMode}</b>
          <small>{withClip.length === 0 ? T.pickNeedsClips : T.pickHelp}</small>
        </button>
      </div>
      <div className="sounds-grid" aria-label={T.gridLabel}>
        {keys.map((k) => {
          const s = soundByKey(k)
          const state = cardState(practice.sounds[k])
          return (
            <span key={k} className={`sound-cell box-${state}`} title={T.states[state === 'new' ? 'new' : state]}>
              {s?.upper.length === 1 ? `${s.upper}${s.lower}` : s?.lower}
            </span>
          )
        })}
      </div>
      <p className="practice-note sounds-legend">
        {(['new', 0, 1, 2, 3] as const).map((s) => (
          <span key={s}>
            <i className={`sound-cell box-${s}`} /> {T.states[s]}
          </span>
        ))}
      </p>
      {noClip > 0 && <p className="practice-note">{T.missingClips(noClip)}</p>}
    </>
  )
}

/** Mode A, "Sprich den Laut": the child says the sound, a parent taps "kann ich" or "noch üben". */
function SayCard({ soundKey, progress, onAnswer }: { soundKey: string; progress: string; onAnswer: (right: boolean) => void }) {
  const T = useT().practice.sounds
  const { practice } = useStudio()
  const play = useClipPlayer()
  const s = soundByKey(soundKey)
  if (!s) return null
  const clip = practice.clips[soundKey]
  return (
    <div className="card sound-card">
      <small className="practice-note">{progress}</small>
      <p className="practice-huge">
        {s.lower} <small className="sound-upper">{s.upper}</small>
      </p>
      <p className="practice-big">{T.saySound}</p>
      {clip && <ClipButton onPlay={() => play(clip)} />}
      <p className="sound-hint">{s.hint}</p>
      <div className="practice-row">
        <button onClick={() => onAnswer(true)}>{T.canDo}</button>
        <button className="secondary" onClick={() => onAnswer(false)}>
          {T.practiseMore}
        </button>
      </div>
      <p className="practice-note">{T.parentTaps}</p>
    </div>
  )
}

/** Mode B, "Welcher Buchstabe?": hear the clip, tap the letter. One try; the right answer is never shown. */
function PickCard({ soundKey, progress, onAnswer }: { soundKey: string; progress: string; onAnswer: (right: boolean) => void }) {
  const t = useT()
  const T = t.practice.sounds
  const { practice } = useStudio()
  const play = useClipPlayer()
  const [choices] = useState(() => letterChoices(soundKey))
  const [picked, setPicked] = useState<string | null>(null)
  const s = soundByKey(soundKey)
  const right = picked !== null && picked === s?.lower
  return (
    <div className="card sound-card">
      <small className="practice-note">{progress}</small>
      <p className="practice-big">{T.whichLetter}</p>
      <ClipButton big onPlay={() => play(practice.clips[soundKey])} />
      <div className="practice-choices">
        {choices.map((c) => (
          <button key={c} className={`practice-choice ${picked === c ? (right ? 'right' : 'wrong') : ''}`} disabled={picked !== null} onClick={() => setPicked(c)}>
            {c}
          </button>
        ))}
      </div>
      {picked !== null && (
        <>
          <p className={right ? 'practice-ok' : 'practice-bad'} role="status">
            {right ? T.right : T.wrong}
          </p>
          <button onClick={() => onAnswer(right)}>{t.common.next}</button>
        </>
      )}
    </div>
  )
}

function ClipButton({ onPlay, big }: { onPlay: () => void; big?: boolean }) {
  const T = useT().practice.sounds
  const muted = useMuted()
  return (
    <button className={`secondary sound-play ${big ? 'big' : ''}`} onClick={onPlay} disabled={muted} aria-label={T.listen}>
      {muted ? <VolumeX /> : <Volume2 />} {T.listen}
    </button>
  )
}
