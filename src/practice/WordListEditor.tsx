import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useStudio } from '@/app/studio'
import type { WordList } from '@/data/types'
import { useT } from '@/i18n'
import { parseWordList, STARTER_WORDS } from './blitz'

// For parents: the week's word lists (paste the list, give it a title). They stay on this device and in backups;
// nothing is sent anywhere. Kind 'blitz' for Blitzlesen, 'lern' for Lernwörter.

/** A new list's id (outside the component: it reads the clock). */
const newListId = (kind: WordList['kind']) => `${kind}-${Date.now().toString(36)}`
const now = () => Date.now()

export function WordListEditor({ kind }: { kind: WordList['kind'] }) {
  const T = useT().practice.lists
  const { practice, updatePractice } = useStudio()
  const lists = practice.wordLists.filter((l) => l.kind === kind).sort((a, b) => b.createdAt - a.createdAt)
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const words = parseWordList(text)

  const edit = (l: WordList | null) => {
    setEditing(l?.id ?? 'new')
    setTitle(l?.title ?? '')
    setText(l?.words.join('\n') ?? '')
  }
  const save = () => {
    const id = editing === 'new' || !editing ? newListId(kind) : editing
    updatePractice((p) => {
      const old = p.wordLists.find((l) => l.id === id)
      const list: WordList = { id, kind, title: title.trim() || T.untitled, words, createdAt: old?.createdAt ?? now() }
      return { ...p, wordLists: old ? p.wordLists.map((l) => (l.id === id ? list : l)) : [...p.wordLists, list] }
    })
    setEditing(null)
  }
  const remove = (l: WordList) => {
    if (!confirm(T.confirmDelete(l.title))) return
    updatePractice((p) => {
      const blitz = { ...p.blitz }
      const lern = { ...p.lern }
      delete blitz[l.id]
      delete lern[l.id]
      return { ...p, wordLists: p.wordLists.filter((x) => x.id !== l.id), blitz, lern }
    })
  }

  return (
    <div className="editor" lang="de">
      {lists.length === 0 && <p className="muted">{T.none}</p>}
      {lists.map((l) => (
        <div key={l.id} className="stepper-row">
          <span>
            <b>{l.title}</b> <small className="muted">({T.count(l.words.length)})</small>
          </span>
          <div className="practice-row">
            <button className="secondary" onClick={() => edit(l)} aria-label={`${T.edit}: ${l.title}`}>
              <Pencil />
            </button>
            <button className="secondary" onClick={() => remove(l)} aria-label={`${T.remove}: ${l.title}`}>
              <Trash2 />
            </button>
          </div>
        </div>
      ))}
      {kind === 'blitz' && <p className="muted">{T.starter(STARTER_WORDS.length)}</p>}
      {editing === null ? (
        <button className="secondary" onClick={() => edit(null)}>
          {T.add}
        </button>
      ) : (
        <div className="editor">
          <label className="field">
            <span>{T.title}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={T.titleExample} />
          </label>
          <label className="field">
            <span>{T.paste}</span>
            <textarea className="word-paste" rows={6} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <p className="muted">
            {T.count(words.length)}: {words.join(' · ') || '–'}
          </p>
          <div className="practice-row">
            <button onClick={save} disabled={words.length === 0}>
              {T.save}
            </button>
            <button className="secondary" onClick={() => setEditing(null)}>
              {T.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
