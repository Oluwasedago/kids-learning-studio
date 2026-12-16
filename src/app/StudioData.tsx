import { type ReactNode, useEffect, useState } from 'react'
import { accessState, earnedSecondsLeft, withStarterAccess } from '@/access/access'
import { useLocalDoc } from '@/data/localDoc'
import { DEFAULT_SETTINGS, EMPTY_PRACTICE, EMPTY_PROGRESS, EMPTY_USAGE, type Practice, type Progress, type Settings, type Usage } from '@/data/types'
import { deviceLang } from '@/i18n'
import { foreignEnglishStage, stageForAge } from '@/lessons/ladder'
import { ageFrom, isoDate } from '@/shared/date'
import { StudioContext, type StudioState } from './studio'

// Everything the screens need, loaded once from the device: settings, progress, the usage log and the practice.

/** The current time, updated every 15 seconds (testable with ?at=HH:MM or ?date=YYYY-MM-DD). */
function useNow(): Date {
  const [now, setNow] = useState(readNow)
  useEffect(() => {
    const t = setInterval(() => setNow(readNow()), 15_000)
    return () => clearInterval(t)
  }, [])
  return now
}

function readNow(): Date {
  const q = new URLSearchParams(location.search)
  const d = new Date()
  const date = q.get('date')?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (date) d.setFullYear(Number(date[1]), Number(date[2]) - 1, Number(date[3]))
  const at = q.get('at')?.match(/^(\d{1,2}):(\d{2})$/)
  if (at) d.setHours(Number(at[1]), Number(at[2]))
  return d
}

export function StudioData({ children }: { children: ReactNode }) {
  const now = useNow()
  const settings = useLocalDoc<Settings>('settings', DEFAULT_SETTINGS)
  const progress = useLocalDoc<Progress>('progress', EMPTY_PROGRESS)
  const usage = useLocalDoc<Usage>('usage', EMPTY_USAGE)
  const practice = useLocalDoc<Practice>('practice', EMPTY_PRACTICE)
  const today = isoDate(now)
  const age = ageFrom(settings.doc.child.birthMonth, settings.doc.child.birthYear, now)
  const stage = settings.doc.child.school?.stage ?? stageForAge(age)
  // English has its own level: lower when English is a foreign language (the app is not in English).
  const lang = settings.doc.lang ?? deviceLang()
  const englishStage = settings.doc.englishStage ?? (lang === 'en' ? stage : foreignEnglishStage(stage))
  const s = withStarterAccess(settings.doc, age)
  const earnedLeft = earnedSecondsLeft(progress.doc, usage.doc, s.rewards, today)

  // The child's colour on buttons and the menu.
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', s.child.accent)
  }, [s.child.accent])

  const state: StudioState = {
    now,
    today,
    age,
    stage,
    stageFor: (subject) => (subject === 'english' ? englishStage : stage),
    settings: s,
    ready: settings.ready && progress.ready && usage.ready && practice.ready,
    // Every change starts from the same filled-in settings the screens show (a new item keeps its starter
    // setting when a parent first changes it, instead of starting from "off").
    updateSettings: (change) => settings.update((doc) => change(withStarterAccess(doc, ageFrom(doc.child.birthMonth, doc.child.birthYear, new Date())))),
    progress: progress.doc,
    updateProgress: progress.update,
    usage: usage.doc,
    updateUsage: usage.update,
    practice: practice.doc,
    updatePractice: practice.update,
    earnedLeft,
    accessOf: (id) => accessState(s.access[id], today, earnedLeft),
  }
  return <StudioContext.Provider value={state}>{children}</StudioContext.Provider>
}
