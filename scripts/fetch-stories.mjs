// Reads the story feeds (src/media/storyFeeds.ts) and writes public/stories.json, which the app reads.
// Runs in the deploy workflow before the build, at every push and once a day (.github/workflows/deploy.yml).
// (New concept: most broadcasters' feeds cannot be read by a web page on another site, because their servers do
// not send a CORS header. A script on GitHub's computers is not a web page, so it can read them; the app then
// reads the result from its own site.)
// A feed that fails today is simply missing from today's list; the build never fails because of a feed.
// Run locally: npm run stories
import { writeFileSync } from 'node:fs'
import { MAX_STORIES, parseFeed, parseWpPosts, STORY_FEEDS, tidyTitle } from '../src/media/storyFeeds.ts'

const UA = 'KidsLearningStudio/1.0 (https://github.com/Oluwasedago/kids-learning-studio; story list)'
const get = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}

const shelves = []
for (const feed of STORY_FEEDS) {
  try {
    let stories = []
    if (feed.kind === 'link') {
      for (let page = 1; page <= 3; page++) {
        let res
        try {
          res = await get(`${feed.url}${page}`)
        } catch (e) {
          if (page === 1) throw e
          break // WordPress answers 400 for a page after the last one
        }
        const posts = await res.json()
        stories.push(...parseWpPosts(posts))
        if (posts.length < 100) break
      }
    } else {
      stories = parseFeed(await (await get(feed.url)).text(), feed.minSeconds)
    }
    stories = stories.slice(0, MAX_STORIES).map((s) => ({ ...s, title: tidyTitle(feed.id, s.title) }))
    shelves.push({ id: feed.id, name: feed.name, lang: feed.lang, kind: feed.kind, stories })
    console.log(`ok   ${feed.id}: ${stories.length} stories`)
  } catch (e) {
    console.log(`FAIL ${feed.id}: ${e.message} (left out today)`)
  }
}
writeFileSync('public/stories.json', JSON.stringify({ updated: Date.now(), shelves }))
console.log(`public/stories.json: ${shelves.length} of ${STORY_FEEDS.length} shelves`)
