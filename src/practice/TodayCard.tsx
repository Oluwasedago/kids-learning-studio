import { useEffect } from 'react'
import { useStudio } from '@/app/studio'
import { useT } from '@/i18n'
import { awardPracticeStar } from '@/progress/progress'
import { Emoji } from '@/shared/Emoji'
import { PART_ITEM, type PracticeItem } from './items'
import { todayPlan } from './today'
import './Practice.css'

/**
 * "Heute": today's practice as a checklist on Learn. When everything a parent switched on is done, the child
 * gets one star for the day (once).
 */
export function TodayCard({ onOpen }: { onOpen: (id: PracticeItem) => void }) {
  const t = useT()
  const T = t.practice.today
  const { practice, progress, updateProgress, today, accessOf } = useStudio()
  const plan = todayPlan(practice, today)
  // Parts whose item is switched off are left out (an item a parent hid cannot be practised).
  const items = plan.items.filter((i) => accessOf(PART_ITEM[i.part]) !== 'hidden')
  const allDone = items.length > 0 && items.every((i) => i.done)
  const starGiven = (progress.practiceStars ?? []).includes(today)
  useEffect(() => {
    if (allDone && !starGiven) updateProgress((p) => awardPracticeStar(p, today))
  }, [allDone, starGiven, today, updateProgress])
  if (items.length === 0) return null

  return (
    <section className="card today-card" lang="de">
      <h3>
        <Emoji name="calendar" size={36} /> {T.title}
      </h3>
      <div className="today-list">
        {items.map((i) => (
          <button key={i.part} className={i.done ? 'done' : ''} onClick={() => onOpen(PART_ITEM[i.part])}>
            <Emoji name={i.done ? 'sparkles' : 'memo'} size={28} /> {t.items[PART_ITEM[i.part]]}
            <small>{i.count ? `${Math.min(i.count.done, i.count.target)} / ${i.count.target}` : i.done ? T.done : T.open}</small>
          </button>
        ))}
      </div>
      <p className="practice-note">{allDone ? T.star : T.starHint}</p>
    </section>
  )
}
