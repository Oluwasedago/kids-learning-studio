import { ArrowLeft } from 'lucide-react'
import { ITEMS } from '@/access/catalogue'
import { StatusBar } from '@/app/Shell'
import { useStopSpeechOnLeave } from '@/audio/useSpeaking'
import { useT } from '@/i18n'
import { useArea } from '@/progress/usage'
import { Emoji } from '@/shared/Emoji'
import { BlitzScreen } from './BlitzScreen'
import type { PracticeItem } from './items'
import { LernScreen } from './LernScreen'
import { SoundsScreen } from './SoundsScreen'
import { WritingScreen } from './WritingScreen'
import './Practice.css'

// Reading and writing practice in German ("Lesen und Schreiben"): one full-screen view per item, opened from the
// tiles on Learn. The content is German whatever the app language, like the English lessons stay English.

export function PracticeHome({ id, onClose }: { id: PracticeItem; onClose: () => void }) {
  const t = useT()
  // Practice counts as learning time, like a mission.
  useArea(`mission:practice-${id}`)
  useStopSpeechOnLeave()
  return (
    <div className="mission-screen practice-screen" lang="de">
      <StatusBar
        left={
          <>
            <button className="secondary mission-back" onClick={onClose} aria-label={t.common.back}>
              <ArrowLeft /> <span>{t.common.back}</span>
            </button>
            <h2>
              <Emoji name={ITEMS[id].emoji} size={40} /> {t.items[id]}
            </h2>
          </>
        }
      />
      <div className="practice-body">
        <p className="practice-learn">
          <Emoji name="gradcap" size={24} /> {t.practice.learns[id]}
        </p>
        {id === 'blitzlesen' && <BlitzScreen />}
        {id === 'lautieren' && <SoundsScreen />}
        {id === 'schreibregeln' && <WritingScreen />}
        {id === 'lernwoerter' && <LernScreen />}
      </div>
    </div>
  )
}
