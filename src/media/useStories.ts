import { useEffect, useState } from 'react'
import { kvGet, kvSet } from '@/data/kv'
import type { StoryList } from './storyFeeds'

/**
 * The story list from the feeds (public/stories.json, written at every deploy and once a day). Always asked from
 * the network (cache: 'no-store', so the service worker does not answer with an old copy); the last list is kept
 * on the device for offline use. null while loading or when there has never been a list.
 */
export function useStories(): StoryList | null {
  const [list, setList] = useState<StoryList | null>(null)
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const saved = await kvGet<StoryList>('stories').catch(() => undefined)
      if (saved && !cancelled) setList(saved)
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}stories.json`, { cache: 'no-store' })
        if (!res.ok) return
        const fresh = (await res.json()) as StoryList
        if (!Array.isArray(fresh.shelves)) return
        if (!cancelled) setList(fresh)
        await kvSet('stories', fresh)
      } catch {
        // Offline: the saved list (if any) stays.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])
  return list
}
