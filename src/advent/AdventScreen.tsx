import { ArrowLeft, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { StatusBar } from '@/app/Shell'
import { useStudio } from '@/app/studio'
import { readOut } from '@/audio/say'
import { ReadIcon } from '@/audio/ReadIcon'
import { useLang, useT } from '@/i18n'
import { flagUrl } from '@/maps/countries'
import { useArea } from '@/progress/usage'
import { Emoji } from '@/shared/Emoji'
import { canOpen, CHRISTMAS_WORLD, type ChristmasCountry, type Door, DOORS, GRID_ORDER, isOpened, MIN_WORDS, openDoor, playableDoors, sleepsUntil, wordRound } from './advent'
import './Advent.css'

type Tab = 'doors' | 'world' | 'words'

/**
 * The Advent calendar, full screen, with two Christmas tabs. 24 doors in a mixed-up grid: today's wiggles, earlier
 * ones can still be opened, later ones say how many sleeps are left.
 */
export function AdventScreen({ onClose }: { onClose: () => void }) {
  const t = useT()
  const { now, progress, updateProgress } = useStudio()
  const [tab, setTab] = useState<Tab>('doors')
  const [shown, setShown] = useState<Door | null>(null)
  const [shut, setShut] = useState<number | null>(null)
  useArea('advent')

  const tap = (door: Door) => {
    if (!canOpen(door.day, now)) return setShut(door.day)
    if (!isOpened(progress, door.day, now)) updateProgress((p) => openDoor(p, door.day, now))
    setShut(null)
    setShown(door)
  }

  return (
    <div className="mission-screen advent-screen">
      <StatusBar
        left={
          <>
            <button className="secondary mission-back" onClick={onClose} aria-label={t.common.back}>
              <ArrowLeft /> <span>{t.common.back}</span>
            </button>
            <h2>
              <Emoji name="calendar" size={40} /> {t.items.advent}
            </h2>
          </>
        }
      />
      <div className="advent-body">
        <div className="segmented advent-tabs" role="tablist">
          {(['doors', 'world', 'words'] as const).map((id) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? '' : 'secondary'} onClick={() => setTab(id)}>
              <Emoji name={{ doors: 'calendar', world: 'globe', words: 'letters' }[id]} size={28} /> {t.advent.tabs[id]}
            </button>
          ))}
        </div>
        {tab === 'doors' && (
          <>
            <div className="advent-grid">
              {GRID_ORDER.map((day) => {
                const door = DOORS[day - 1]
                const opened = isOpened(progress, day, now)
                const today = now.getMonth() === 11 && now.getDate() === day && !opened
                return (
                  <button key={day} className={`advent-door ${opened ? 'opened' : ''} ${today ? 'today' : ''} ${canOpen(day, now) ? '' : 'shut'}`} onClick={() => tap(door)} aria-label={t.advent.door(day)}>
                    {opened ? <Emoji name={door.emoji} size={44} /> : <b>{day}</b>}
                  </button>
                )
              })}
            </div>
            {shut !== null && <p className="advent-shut">{t.advent.sleeps(sleepsUntil(shut, now))}</p>}
          </>
        )}
        {tab === 'world' && <ChristmasWorld />}
        {tab === 'words' && <ChristmasWords />}
      </div>
      {shown && <DoorView door={shown} onClose={() => setShown(null)} />}
    </div>
  )
}

/** Behind a door: the picture, the word in the app language and in English, and a fact; read aloud. */
function DoorView({ door, onClose }: { door: Door; onClose: () => void }) {
  const t = useT()
  const lang = useLang()
  const text = `${door.word[lang]}. ${door.fact[lang]}`
  return (
    <div className="pin-overlay" role="dialog" aria-label={t.advent.door(door.day)}>
      <div className="pin-box advent-inside">
        <button className="pin-close secondary" onClick={onClose} aria-label={t.common.close}>
          <X />
        </button>
        <small className="muted">{t.advent.door(door.day)}</small>
        <Emoji name={door.emoji} size={120} />
        <h2>{door.word[lang]}</h2>
        {lang !== 'en' && (
          <p className="advent-english" lang="en">
            {t.advent.inEnglish}: <b>{door.word.en}</b>
          </p>
        )}
        <p>{door.fact[lang]}</p>
        <button className="secondary advent-read" onClick={() => readOut(text, lang)} aria-label={t.mission.hear}>
          <ReadIcon text={text} />
        </button>
      </div>
    </div>
  )
}

function ChristmasWorld() {
  return (
    <div className="christmas-world">
      {CHRISTMAS_WORLD.map((c) => (
        <CountryCard key={c.code} country={c} />
      ))}
    </div>
  )
}

function CountryCard({ country }: { country: ChristmasCountry }) {
  const t = useT()
  const lang = useLang()
  const [flag, setFlag] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void flagUrl(country.code).then((url) => alive && setFlag(url))
    return () => {
      alive = false
    }
  }, [country.code])
  const text = `${country.name[lang]}. ${country.text[lang]}`
  return (
    <section className="card christmas-country">
      <h3 className="card-title">
        {flag ? <img className="christmas-flag" src={flag} alt="" /> : <Emoji name={country.emoji} size={32} />} {country.name[lang]}
        <button className="secondary advent-read" onClick={() => readOut(text, lang)} aria-label={t.mission.hear}>
          <ReadIcon text={text} />
        </button>
      </h3>
      <p>{country.text[lang]}</p>
    </section>
  )
}

/** Picture → the right word, with the doors opened so far (English, or the app language). */
function ChristmasWords() {
  const t = useT()
  const lang = useLang()
  const { now } = useStudio()
  const doors = playableDoors(now)
  const [round, setRound] = useState(() => wordRound(doors, lang))
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  if (!round) return <p className="card muted">{t.advent.wordsLater(MIN_WORDS)}</p>
  const right = round.door.word[round.ask]
  const pick = (w: string) => {
    if (picked) return
    setPicked(w)
    if (w === right) setScore((s) => s + 1)
    setTimeout(() => {
      setPicked(null)
      setRound(wordRound(doors, lang))
    }, 1100)
  }
  return (
    <section className="card christmas-words">
      <p className="muted">{t.advent.wordsHelp(round.ask === 'en' ? 'English' : { de: 'Deutsch', fr: 'Français', en: 'English' }[round.ask])}</p>
      <Emoji name={round.door.emoji} size={130} />
      <div className="christmas-choices">
        {round.choices.map((w) => (
          <button key={w} lang={round.ask} className={`secondary ${picked === w ? (w === right ? 'right' : 'wrong') : ''}`} onClick={() => pick(w)}>
            {w}
          </button>
        ))}
      </div>
      <span className="pill">
        <Emoji name="star" size={22} /> {score}
      </span>
    </section>
  )
}
