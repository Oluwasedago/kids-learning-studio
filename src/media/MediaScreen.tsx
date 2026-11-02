import { ArrowLeft, Pause, Play, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { isOpen } from '@/access/access'
import type { ItemId } from '@/access/catalogue'
import { StatusBar } from '@/app/Shell'
import { useStudio } from '@/app/studio'
import { useLang, useT } from '@/i18n'
import { useArea } from '@/progress/usage'
import { ItemTile } from '@/rewards/ItemTile'
import { clock } from '@/shared/clock'
import { Emoji } from '@/shared/Emoji'
import { STORY_RATES, usePlayer } from './player'
import { shelfVideos, VIDEO_SHELVES } from './library'
import { COLLECTIONS, type Collection, embedUrl, stationsFor, thumbnail } from './sources'
import { STORY_FEEDS, type StoryLang, type StoryShelf } from './storyFeeds'
import { useStories } from './useStories'
import '@/games/Games.css'
import './Media.css'

type Tab = 'radio' | 'stories' | 'videos'
const TABS: { id: Tab; emoji: string }[] = [
  { id: 'radio', emoji: 'radio' },
  { id: 'stories', emoji: 'openbook' },
  { id: 'videos', emoji: 'tv' },
]

/** Media: radio, stories and the parents' videos, each only when switched on (and open or earned). */
export function MediaScreen({ start }: { start?: ItemId | null }) {
  const t = useT()
  const { accessOf } = useStudio()
  const tabs = TABS.filter((x) => accessOf(x.id) !== 'hidden')
  const [tab, setTab] = useState<Tab>(() => tabs.find((x) => x.id === start)?.id ?? tabs[0]?.id ?? 'radio')
  if (tabs.length === 0) return null
  return (
    <div className="listen">
      <div className="shelf-tabs" role="tablist">
        {tabs.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === tab} className={x.id === tab ? '' : 'secondary'} onClick={() => setTab(x.id)}>
            <Emoji name={x.emoji} size={32} /> {t.items[x.id]}
          </button>
        ))}
        <NowPlaying />
      </div>
      {isOpen(accessOf(tab)) ? (
        tab === 'radio' ? <RadioTab /> : tab === 'stories' ? <StoriesTab /> : <VideosTab />
      ) : (
        <div className="listen-locked">
          <ItemTile id={tab} onOpen={() => {}} />
        </div>
      )}
    </div>
  )
}

/** What is playing, with pause and stop, on every tab. */
function NowPlaying() {
  const t = useT()
  const p = usePlayer()
  if (!p.playing) return null
  return (
    <span className="now-playing pill">
      {p.state === 'loading' ? t.listen.loading : p.state === 'error' ? t.listen.error : p.playing.title}
      <button className="secondary" onClick={p.toggle} aria-label={p.state === 'playing' ? t.listen.pause : t.listen.play}>
        {p.state === 'playing' ? <Pause /> : <Play />}
      </button>
      <button className="secondary" onClick={p.stop} aria-label={t.listen.stop}>
        <Square />
      </button>
    </span>
  )
}

function RadioTab() {
  const t = useT()
  const { settings } = useStudio()
  const p = usePlayer()
  const lang = useLang()
  const stations = [...stationsFor(lang), ...settings.stations.map((s) => ({ ...s, emoji: 'radio', builtIn: false }))]
  return (
    <div className="listen-grid">
      {stations.map((s) => {
        const on = p.playing?.id === s.id
        return (
          <button key={s.id} className={`card station ${on ? 'on' : ''}`} onClick={() => (on ? p.stop() : p.play({ item: 'radio', id: s.id, title: s.name, url: s.url, live: true }))}>
            <Emoji name={s.emoji} size={72} />
            <span>
              <h3>{s.name}</h3>
              <small>{s.builtIn ? t.stations[s.id as keyof typeof t.stations] : t.listen.addedByParent}</small>
            </span>
            <span className="station-go">{on ? <Square fill="currentColor" /> : <Play fill="currentColor" />}</span>
            {on && p.state === 'playing' && <span className="pill live">● {t.listen.live}</span>}
          </button>
        )
      })}
      <p className="muted listen-note">{t.listen.radioNote}</p>
    </div>
  )
}

/** A feed's website, for the credit line. */
const feedSite = (url: string) => {
  try {
    return new URL(url).origin
  } catch {
    return url
  }
}

/**
 * Stories: a language switch above the shelves (English: LibriVox classics, Storynory, Kooky Kids World; German:
 * Betthupferl, Ohrenbär, Gute Nacht mit der Maus, Kakadu). The app language comes first.
 */
function StoriesTab() {
  const t = useT()
  const lang = useLang()
  const list = useStories()
  const [storyLang, setStoryLang] = useState<StoryLang>(lang === 'de' ? 'de' : 'en')
  const [open, setOpen] = useState<Collection | null>(null)
  const [links, setLinks] = useState<StoryShelf | null>(null)
  if (open) return <CollectionView collection={open} onBack={() => setOpen(null)} />
  if (links) return <LinkShelf shelf={links} onBack={() => setLinks(null)} />
  const shelves = (list?.shelves ?? []).filter((s) => s.lang === storyLang && s.stories.length > 0)
  const asCollection = (s: StoryShelf): Collection => ({
    id: s.id,
    title: s.name,
    author: s.name,
    emoji: 'openbook',
    source: feedSite(STORY_FEEDS.find((f) => f.id === s.id)?.url ?? ''),
    feed: true,
    tracks: s.stories.map((x) => ({ id: `${s.id}:${x.id}`, title: x.title, url: x.url, length: x.duration ?? 0 })),
  })
  return (
    <div className="listen-grid">
      <div className="segmented story-langs" role="radiogroup" aria-label={t.listen.storyLanguage}>
        {(['en', 'de'] as const).map((l) => (
          <button key={l} role="radio" aria-checked={storyLang === l} lang={l} className={storyLang === l ? '' : 'secondary'} onClick={() => setStoryLang(l)}>
            {l === 'en' ? 'English' : 'Deutsch'}
          </button>
        ))}
      </div>
      {storyLang === 'en' &&
        COLLECTIONS.map((c) => (
          <button key={c.id} className="card station" onClick={() => setOpen(c)}>
            <Emoji name={c.emoji} size={72} />
            <span>
              <h3>{c.title}</h3>
              <small>
                {c.author} · {t.listen.stories(c.tracks.length)}
              </small>
            </span>
          </button>
        ))}
      {shelves.map((s) => (
        <button key={s.id} className="card station" onClick={() => (s.kind === 'link' ? setLinks(s) : setOpen(asCollection(s)))}>
          {s.stories[0]?.image ? <img className="station-cover" src={s.stories[0].image} alt="" loading="lazy" /> : <Emoji name="openbook" size={72} />}
          <span>
            <h3>{s.name}</h3>
            <small>
              {t.listen.stories(s.stories.length)} · {t.listen.feedAbout[s.id as keyof typeof t.listen.feedAbout] ?? ''}
            </small>
          </span>
        </button>
      ))}
      {!list && <p className="muted listen-note">{t.listen.noFeeds}</p>}
      <p className="muted listen-note">{storyLang === 'en' ? t.listen.storiesNote : t.listen.feedNote}</p>
    </div>
  )
}

/** A website's stories (Kooky Kids World): cover and title, each opening on their own page. */
function LinkShelf({ shelf, onBack }: { shelf: StoryShelf; onBack: () => void }) {
  const t = useT()
  return (
    <div className="card story-list">
      <h3 className="card-title">
        <button className="secondary" onClick={onBack} aria-label={t.common.back}>
          <ArrowLeft />
        </button>
        <Emoji name="openbook" size={40} /> {shelf.name}
      </h3>
      <small className="muted">{t.listen.linkNote(shelf.name)}</small>
      <div className="link-stories">
        {shelf.stories.map((s) => (
          <a key={s.id} className="card link-story" href={s.url} target="_blank" rel="noreferrer">
            {s.image ? <img src={s.image} alt="" loading="lazy" /> : <Emoji name="openbook" size={56} />}
            <b>{s.title}</b>
          </a>
        ))}
      </div>
    </div>
  )
}

function CollectionView({ collection, onBack }: { collection: Collection; onBack: () => void }) {
  const t = useT()
  const p = usePlayer()
  return (
    <div className="card story-list">
      <h3 className="card-title">
        <button className="secondary" onClick={onBack} aria-label={t.common.back}>
          <ArrowLeft />
        </button>
        <Emoji name={collection.emoji} size={40} /> {collection.title}
      </h3>
      <div className="story-speed" role="radiogroup" aria-label={t.listen.speed}>
        <span>{t.listen.speed}</span>
        {STORY_RATES.map((r) => (
          <button key={r} role="radio" aria-checked={p.rate === r} className={p.rate === r ? '' : 'secondary'} onClick={() => p.setRate(r)}>
            <Emoji name={r === 0.75 ? 'animal-snail' : r === 0.9 ? 'animal-turtle' : 'animal-rabbit'} size={28} /> {t.listen.speeds[r === 0.75 ? 'slow' : r === 0.9 ? 'slower' : 'normal']}
          </button>
        ))}
      </div>
      <ol>
        {collection.tracks.map((tr) => {
          const on = p.playing?.id === tr.id
          return (
            <li key={tr.id} className={on ? 'on' : ''}>
              <button className={on ? '' : 'secondary'} onClick={() => (on ? p.toggle() : p.play({ item: 'stories', id: tr.id, title: tr.title, url: tr.url, live: false }))}>
                {on && p.state === 'playing' ? <Pause /> : <Play />}
              </button>
              <span>
                <b>{tr.title}</b>
                <small className="muted">{on && p.duration ? `${clock(p.time)} / ${clock(p.duration)}` : clock(tr.length)}</small>
              </span>
            </li>
          )
        })}
      </ol>
      <small className="muted">
        {collection.feed ? t.listen.feedCredit(collection.author) : t.listen.credit(collection.author)}{' '}
        <a href={collection.source} target="_blank" rel="noreferrer">
          {collection.feed ? new URL(collection.source).hostname : 'archive.org'}
        </a>
      </small>
    </div>
  )
}

/** Videos: the parents' own first, then the library shelves (how things are made and work, live animal cams). */
function VideosTab() {
  const t = useT()
  const lang = useLang()
  const { settings, accessOf } = useStudio()
  const p = usePlayer()
  const [playing, setPlaying] = useState<{ kind: 'video' | 'playlist'; id: string; title: string } | null>(null)
  const watch = (v: { kind: 'video' | 'playlist'; id: string; title: string }) => {
    p.stop()
    setPlaying(v)
  }
  const card = (v: { kind: 'video' | 'playlist'; id: string; title: string }, sub?: string, live?: boolean) => {
    const thumb = thumbnail(v)
    return (
      <button key={v.id} className="card video-card" onClick={() => watch(v)}>
        {thumb ? <img src={thumb} alt="" loading="lazy" /> : <Emoji name="tv" size={72} />}
        {live && <span className="pill live video-live">{t.listen.live}</span>}
        <b>{v.title}</b>
        {sub && <small className="muted">{sub}</small>}
      </button>
    )
  }
  if (settings.videos.length === 0 && !settings.videoLibrary) return <p className="card muted">{t.listen.noVideos}</p>
  return (
    <div className="video-shelves">
      {settings.videos.length > 0 && (
        <section>
          <h3 className="shelf-title">
            <Emoji name="heart" size={30} /> {t.videos.fromParents}
          </h3>
          <div className="listen-grid">{settings.videos.map((v) => card(v))}</div>
        </section>
      )}
      {settings.videoLibrary &&
        VIDEO_SHELVES.map((shelf) => (
          <section key={shelf}>
            <h3 className="shelf-title">
              <Emoji name={shelf === 'made' ? 'factory' : shelf === 'works' ? 'gear' : 'paws'} size={30} /> {t.videos.shelves[shelf]}
            </h3>
            {shelf === 'cams' && <small className="muted">{t.videos.camsNote}</small>}
            <div className="listen-grid">{shelfVideos(shelf, lang).map((v) => card({ kind: 'video', id: v.id, title: v.title }, v.channel, v.live))}</div>
          </section>
        ))}
      {playing && <VideoPlayer video={playing} earned={accessOf('videos') === 'earned'} onClose={() => setPlaying(null)} />}
    </div>
  )
}

function VideoPlayer({ video, earned, onClose }: { video: { kind: 'video' | 'playlist'; id: string; title: string }; earned: boolean; onClose: () => void }) {
  const t = useT()
  const { earnedLeft, accessOf } = useStudio()
  const open = isOpen(accessOf('videos'))
  useArea('watch:videos', earned)
  // Earned time used up (or videos switched off) while watching: the player closes.
  useEffect(() => {
    if (!open) onClose()
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="game-frame">
      <StatusBar
        left={
          <>
            <button onClick={onClose}>
              <ArrowLeft /> {t.common.back}
            </button>
            <h2>{video.title}</h2>
            {earned && <span className="pill">{clock(earnedLeft)}</span>}
          </>
        }
      />
      {/* No popups and no navigating away from the app. */}
      <iframe className="video-frame" src={embedUrl(video)} title={video.title} allow="autoplay; fullscreen; encrypted-media" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" />
    </div>
  )
}
