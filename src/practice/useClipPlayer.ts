import { useEffect, useRef } from 'react'
import { useMuted } from '@/audio/useSpeaking'

/** Plays a parent's recorded clip; stops when another one starts or the view closes. Silent while muted. */
export function useClipPlayer() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const muted = useMuted()
  useEffect(() => () => audio.current?.pause(), [])
  return (url: string | undefined) => {
    audio.current?.pause()
    if (!url || muted) return
    audio.current = new Audio(url)
    void audio.current.play().catch(() => {})
  }
}
