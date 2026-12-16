import { Mic, Play, Trash2, Upload } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { useStudio } from '@/app/studio'
import { useT } from '@/i18n'
import { dataUrlBytes, MAX_CLIP_BYTES, SOUNDS } from './sounds'
import { useClipPlayer } from './useClipPlayer'
import './Sounds.css'

// For parents (on the parent screen, behind the PIN): a short clip per letter sound, recorded with the device's
// microphone (at most 2 seconds) or imported from a file. Stored as a data URL in the practice document, so it is
// part of every backup. Whether recording works in every browser (Amazon Kids, Fire) is still to verify.

const MAX_MS = 2000
/** The clock, read outside the component (only when recording starts and stops). */
const clock = () => performance.now()

const canRecord = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

export function ClipRecorder() {
  const T = useT().practice.clips
  const { practice, updatePractice } = useStudio()
  const play = useClipPlayer()
  const [recording, setRecording] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [lengths, setLengths] = useState<Record<string, number>>({})
  const [recordable, setRecordable] = useState(canRecord)
  const fileFor = useRef<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const save = async (key: string, blob: Blob) => {
    const url = await readAsDataUrl(blob)
    if (dataUrlBytes(url) > MAX_CLIP_BYTES) return setMessage(T.tooBig)
    updatePractice((p) => ({ ...p, clips: { ...p.clips, [key]: url } }))
    setMessage(T.saved(key))
  }

  const record = async (key: string) => {
    setMessage('')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setRecordable(false)
      return setMessage(T.noMic)
    }
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    const started = clock()
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop())
      setRecording(null)
      setLengths((l) => ({ ...l, [key]: Math.round((clock() - started) / 100) / 10 }))
      void save(key, new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
    }
    rec.start()
    setRecording(key)
    setTimeout(() => rec.state === 'recording' && rec.stop(), MAX_MS)
  }

  const importFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const key = fileFor.current
    e.target.value = ''
    if (file && key) void save(key, file)
  }
  const pickFile = (key: string) => {
    fileFor.current = key
    fileInput.current?.click()
  }
  const remove = (key: string) =>
    updatePractice((p) => {
      const clips = { ...p.clips }
      delete clips[key]
      return { ...p, clips }
    })

  return (
    <div className="clip-list" lang="de">
      <p className="muted">{T.intro}</p>
      {!recordable && <p className="practice-bad">{T.noMic}</p>}
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
      <input ref={fileInput} type="file" accept="audio/*" hidden onChange={importFile} />
      {SOUNDS.map((s) => {
        const clip = practice.clips[s.key]
        return (
          <div key={s.key} className="clip-row">
            <b>{s.lower}</b>
            <span className="clip-state">
              {recording === s.key ? <span className="clip-recording" aria-label={T.recording} /> : clip ? T.has(lengths[s.key]) : T.none}
            </span>
            {recordable && (
              <button className="secondary" onClick={() => void record(s.key)} disabled={recording !== null} aria-label={`${T.record} ${s.lower}`}>
                <Mic /> {T.record}
              </button>
            )}
            <button className="secondary" onClick={() => pickFile(s.key)} disabled={recording !== null} aria-label={`${T.import} ${s.lower}`}>
              <Upload />
            </button>
            {clip && (
              <>
                <button className="secondary" onClick={() => play(clip)} aria-label={`${T.play} ${s.lower}`}>
                  <Play />
                </button>
                <button className="secondary" onClick={() => remove(s.key)} aria-label={`${T.remove} ${s.lower}`}>
                  <Trash2 />
                </button>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
