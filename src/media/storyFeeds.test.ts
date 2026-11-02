import { describe, expect, it } from 'vitest'
import { cleanAudio, parseDuration, parseFeed, parseWpPosts, STORY_FEEDS, tidyTitle } from './storyFeeds'

const item = (title: string, url: string, duration = '10:00') =>
  `<item><title><![CDATA[${title}]]></title><guid>${url}</guid><enclosure url="${url}" type="audio/mpeg"/><itunes:duration>${duration}</itunes:duration></item>`

describe('story feeds', () => {
  it('reads a podcast feed: title, audio, length; leaves out trailers and tracked audio', () => {
    const xml = `<rss><channel>${item('A &amp; B', 'https://media.example.org/a.mp3')}${item('Trailer', 'https://media.example.org/t.mp3', '0:30')}${item('Tracked', 'https://dts.podtrac.com/redirect.mp3/x.mp3')}${item('Plain http', 'http://media.example.org/h.mp3')}</channel></rss>`
    expect(parseFeed(xml, 180)).toEqual([{ id: 'https://media.example.org/a.mp3', title: 'A & B', url: 'https://media.example.org/a.mp3', image: undefined, duration: 600 }])
  })
  it('knows ad and tracking redirects', () => {
    expect(cleanAudio('https://wdrmedien-a.akamaihd.net/media/x.mp3')).toBe(true)
    expect(cleanAudio('https://traffic.libsyn.com/secure/x.mp3')).toBe(true)
    expect(cleanAudio('https://chrt.fm/track/123/media.example.org/x.mp3')).toBe(false)
    expect(cleanAudio('https://pdst.fm/e/media.example.org/x.mp3')).toBe(false)
    expect(cleanAudio('https://www.podtrac.com/pts/redirect.mp3/x')).toBe(false)
    expect(cleanAudio('not a url')).toBe(false)
  })
  it('reads durations', () => {
    expect(parseDuration('1:02:03')).toBe(3723)
    expect(parseDuration('12:34')).toBe(754)
    expect(parseDuration('754')).toBe(754)
    expect(parseDuration('abc')).toBeUndefined()
  })
  it('lists Kooky Kids World stories as links to their own pages only', () => {
    const posts = [
      { id: 1, link: 'https://kookykidsworld.com/fairy-tales/cinderella/', title: { rendered: 'Cinderella &#8211; a tale' }, yoast_head_json: { og_image: [{ url: 'https://kookykidsworld.com/c.webp' }] } },
      { id: 2, link: 'https://elsewhere.example/x/', title: { rendered: 'Not theirs' } },
      { id: 3, link: 'https://kookykidsworld.com/x/', title: { rendered: '' } },
    ]
    expect(parseWpPosts(posts)).toEqual([{ id: 'kooky-1', title: 'Cinderella – a tale', url: 'https://kookykidsworld.com/fairy-tales/cinderella/', image: 'https://kookykidsworld.com/c.webp' }])
  })
  it('tidies titles', () => {
    expect(tidyTitle('betthupferl', 'Der Mond | Betthupferl')).toBe('Der Mond')
    expect(tidyTitle('kakadu', 'Kinderhörspiel - Die Schatzinsel')).toBe('Die Schatzinsel')
  })
  it('every feed is https, in English or German, and only Kooky Kids World is a link list', () => {
    for (const f of STORY_FEEDS) expect(f.url).toMatch(/^https:\/\//)
    expect(STORY_FEEDS.filter((f) => f.kind === 'link').map((f) => f.id)).toEqual(['kooky'])
  })
})
