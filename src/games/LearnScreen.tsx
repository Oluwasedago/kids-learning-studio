import { useState } from 'react'
import { ITEMS, SUBJECTS, type Subject } from '@/access/catalogue'
import { useStudio } from '@/app/studio'
import { useLang, useT } from '@/i18n'
import { LADDERS, stageTags } from '@/lessons/ladder'
import { skillName } from '@/lessons/text'
import { LibraryScreen, type Shelf } from '@/library/LibraryScreen'
import { WorldMap } from '@/maps/WorldMap'
import { MissionScreen } from '@/missions/MissionScreen'
import { detectDevice } from '@/install/device'
import { khanKidsLink } from '@/learn/khanKids'
import { openAnton } from '@/learn/anton'
import { PRACTICE_ITEMS, type PracticeItem } from '@/practice/items'
import { PracticeHome } from '@/practice/PracticeHome'
import { TodayCard } from '@/practice/TodayCard'
import { ItemTile } from '@/rewards/ItemTile'
import { levelOf } from '@/progress/progress'
import { Emoji } from '@/shared/Emoji'
import './Games.css'

/** A pastel card colour per subject (CSS tokens, so dark mode works). */
const COLORS: Record<Subject, string> = { maths: 'var(--sky-soft)', english: 'var(--accent-soft)', world: 'var(--peach-soft)', patterns: 'var(--lilac-soft)' }

/**
 * Learn: today's reading and writing practice, the library (places and animals), the practice tiles, then every
 * enabled subject with the skill being practised now.
 */
export function LearnScreen() {
  const t = useT()
  const { accessOf, progress, stageFor } = useStudio()
  const lang = useLang()
  const [subject, setSubject] = useState<Subject | null>(null)
  const [shelf, setShelf] = useState<Shelf | null>(null)
  const [map, setMap] = useState(false)
  const [practice, setPractice] = useState<PracticeItem | null>(null)
  const subjects = SUBJECTS.filter((s) => accessOf(s) !== 'hidden')

  return (
    <div className="games-screen">
      <TodayCard onOpen={setPractice} />
      {/* The world map and the library first: places and animals of the world. */}
      <ItemTile id="worldmap" className="game-card library-tile" onOpen={() => setMap(true)}>
        <span className="game-learn">{t.itemLearn.worldmap}</span>
      </ItemTile>
      {(['places', 'animals'] as const).map((id) => (
        <ItemTile key={id} id={id} className="game-card library-tile" onOpen={() => setShelf(id)}>
          <span className="game-learn">{t.itemLearn[id]}</span>
        </ItemTile>
      ))}
      {/* Reading and writing practice in German (Blitzlesen, letter sounds, writing rules, spelling words). */}
      {PRACTICE_ITEMS.map((id) => (
        <ItemTile key={id} id={id} className="game-card library-tile" onOpen={() => setPractice(id)}>
          <span className="game-learn">{t.itemLearn[id]}</span>
        </ItemTile>
      ))}
      {subjects.map((s) => {
        const steps = LADDERS[s]
        const level = Math.min(levelOf(progress, s, stageFor(s)), steps.length - 1)
        const step = steps[level]
        const tags = stageTags(step.stage)
        return (
          <button key={s} className="game-card learn-card" style={{ background: COLORS[s] }} onClick={() => setSubject(s)}>
            <Emoji name={ITEMS[s].emoji} size={84} className="game-emoji" />
            <h3>{t.items[s]}</h3>
            <p>{skillName(step, lang)}</p>
            <span className="game-learn">
              {t.learn.step(level + 1, steps.length)} · {t.learn.about(tags.cambridge)}
            </span>
            <span className="game-go">{t.learn.practise}</span>
          </button>
        )
      })}
      {/* Khan Academy Kids: a free app of its own (off until a parent switches it on); opens it or its store page. */}
      <ItemTile id="khankids" className="game-card library-tile" onOpen={() => window.open(khanKidsLink(detectDevice(navigator.userAgent, navigator.maxTouchPoints)), '_blank', 'noopener')}>
        <span className="game-learn">{t.itemLearn.khankids}</span>
      </ItemTile>
      {/* ANTON: a free learning app of its own (off until a parent switches it on); opens its web app. */}
      <ItemTile id="anton" className="game-card library-tile" onOpen={openAnton}>
        <span className="game-learn">{t.itemLearn.anton}</span>
      </ItemTile>
      {practice && <PracticeHome id={practice} onClose={() => setPractice(null)} />}
      {subject && <MissionScreen subject={subject} onClose={() => setSubject(null)} />}
      {shelf && <LibraryScreen shelf={shelf} onClose={() => setShelf(null)} />}
      {map && <WorldMap onClose={() => setMap(false)} />}
    </div>
  )
}
