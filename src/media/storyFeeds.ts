// Story feeds: podcast feeds of children's stories, and one website that is only linked to.
// Static apps cannot read most feeds in the browser (the broadcasters send no CORS header), so
// scripts/fetch-stories.mjs reads them when the site is built (at every deploy and once a day, see
// .github/workflows/deploy.yml) and writes public/stories.json. The audio still plays straight from the
// broadcaster: nothing is copied. Checked 2 Nov 2026: every feed's audio comes from the broadcaster's own
// servers, with no ad or tracking redirect (feeds with those are left out, see docs/CONTENT.md).
// Plain TypeScript without path aliases, so the Node script can import this file as it is. Pure (tested).

export type StoryLang = 'en' | 'de'

export interface StoryFeed {
  id: string
  name: string
  lang: StoryLang
  /** 'rss': a podcast feed (stories play in the app); 'link': a website the story list only links to. */
  kind: 'rss' | 'link'
  url: string
  /** Leave out pieces shorter than this (trailers). */
  minSeconds?: number
  about: string
}

export const STORY_FEEDS: StoryFeed[] = [
  {
    id: 'storynory',
    name: 'Storynory',
    lang: 'en',
    kind: 'rss',
    url: 'https://feeds.feedburner.com/storynory',
    about: 'Free stories for children in British English, 10 to 20 minutes.',
  },
  {
    // Their copyright page asks not to reproduce stories or pictures but to send readers to their site: only the
    // title, cover and a link to each story's own page are listed; nothing is played or copied in the app.
    id: 'kooky',
    name: 'Kooky Kids World',
    lang: 'en',
    kind: 'link',
    url: 'https://kookykidsworld.com/wp-json/wp/v2/posts?per_page=100&lang=en&_fields=id,link,title,yoast_head_json.og_image&page=',
    about: 'Stories to read and listen to on their website.',
  },
  {
    id: 'betthupferl',
    name: 'Betthupferl (BR)',
    lang: 'de',
    kind: 'rss',
    url: 'https://feeds.br.de/betthupferl/feed.xml',
    about: 'A good-night story of about 5 minutes, every day, from age 5.',
  },
  {
    id: 'ohrenbaer',
    name: 'Ohrenbär (rbb, NDR)',
    lang: 'de',
    kind: 'rss',
    url: 'https://www.ohrenbaer.de/podcast/podcast.feed.podcast.xml',
    about: 'Stories for children of 4 to 8, about 10 minutes, often in parts.',
  },
  {
    id: 'maus',
    name: 'Gute Nacht mit der Maus (WDR)',
    lang: 'de',
    kind: 'rss',
    url: 'https://kinder.wdr.de/radio/diemaus/audio/gute-nacht-mit-der-maus/diemaus-gute-nacht-104.podcast',
    minSeconds: 180,
    about: 'Good-night stories, funny stories and songs.',
  },
  {
    id: 'kakadu',
    name: 'Kakadu Kinderhörspiel (Deutschlandfunk Kultur)',
    lang: 'de',
    kind: 'rss',
    url: 'https://www.kakadu.de/kinderhoerspiel-118.xml',
    about: 'Longer radio plays (20 to 55 minutes), for a weekend.',
  },
]

export interface FeedStory {
  id: string
  title: string
  /** The audio file (rss) or the story's web page (link). */
  url: string
  image?: string
  /** Seconds. */
  duration?: number
}

export interface StoryShelf {
  id: string
  name: string
  lang: StoryLang
  kind: 'rss' | 'link'
  stories: FeedStory[]
}

/** What fetch-stories.mjs writes and the app reads. */
export interface StoryList {
  /** ms since 1970. */
  updated: number
  shelves: StoryShelf[]
}

export const MAX_STORIES = 60

/** Audio hosts that count downloads for adverts or tracking: a feed whose audio goes through one is left out. */
const TRACKING = /(^|\.)(podtrac\.com|chartable\.com|chrt\.fm|pdst\.fm|podsights\.com|claritaspod\.com|op3\.dev|pfx\.vpixl\.com|arttrk\.com|mgln\.ai|veritonic\.com|podscribe\.com|adswizz\.com|megaphone\.fm|spotify\.com|simplecastaudio\.com)$/i

/** True for a plain https audio link that does not pass through an ad or tracking service. */
export function cleanAudio(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && !TRACKING.test(u.hostname) && !/(podtrac|chrt\.fm|pdst\.fm|op3\.dev)\//i.test(u.pathname)
  } catch {
    return false
  }
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#8217;/g, '’')
    .replace(/&#8211;/g, '–')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8220;|&#8221;/g, '"')
    .trim()

/** "1:02:03", "12:34" or "754" as seconds. */
export function parseDuration(text: string | undefined): number | undefined {
  if (!text) return undefined
  const parts = text.trim().split(':').map(Number)
  if (parts.length === 0 || parts.some((n) => !Number.isFinite(n))) return undefined
  return parts.reduce((total, n) => total * 60 + n, 0)
}

/** The stories in an RSS podcast feed, newest first as in the feed; items without clean https audio are left out. */
export function parseFeed(xml: string, minSeconds = 0): FeedStory[] {
  const out: FeedStory[] = []
  for (const [, item] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const url = item.match(/<enclosure\b[^>]*\burl="([^"]+)"/)?.[1]
    const title = item.match(/<title\b[^>]*>([\s\S]*?)<\/title>/)?.[1]
    if (!url || !title) continue
    const audio = decode(url)
    if (!cleanAudio(audio)) continue
    const duration = parseDuration(item.match(/<itunes:duration>([^<]*)<\/itunes:duration>/)?.[1])
    if (minSeconds && duration !== undefined && duration < minSeconds) continue
    const guid = item.match(/<guid\b[^>]*>([\s\S]*?)<\/guid>/)?.[1]
    const image = item.match(/<itunes:image\b[^>]*\bhref="([^"]+)"/)?.[1]
    out.push({ id: decode(guid ?? audio), title: decode(title), url: audio, image: image ? decode(image) : undefined, duration })
    if (out.length >= MAX_STORIES) break
  }
  return out
}

/** Shorter titles for some feeds ("Titel | Betthupferl" → "Titel"). */
export function tidyTitle(feed: string, title: string): string {
  if (feed === 'betthupferl') return title.split(' | ')[0]
  if (feed === 'kakadu') return title.replace(/^Kinderhörspiel\s*-\s*/, '')
  return title
}

export interface WpPost {
  id: number
  link: string
  title?: { rendered?: string }
  yoast_head_json?: { og_image?: { url?: string }[] }
}

/** Stories from a WordPress post list: title, cover and the story's own page (a link, never audio or text). */
export function parseWpPosts(posts: WpPost[], site = 'https://kookykidsworld.com/'): FeedStory[] {
  return posts
    .filter((p) => p.link?.startsWith(site) && p.title?.rendered)
    .map((p) => ({ id: `kooky-${p.id}`, title: decode(p.title!.rendered!), url: p.link, image: p.yoast_head_json?.og_image?.[0]?.url }))
}
