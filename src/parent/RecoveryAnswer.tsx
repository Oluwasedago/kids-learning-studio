import { useState } from 'react'
import { useStudio } from '@/app/studio'
import { useT } from '@/i18n'
import { Emoji } from '@/shared/Emoji'
import { makePin, MIN_ANSWER, normalizeAnswer } from './pin'

/**
 * The parent's email address or secret word for a forgotten PIN: typed once (in the setup wizard or later on the
 * parent screen), saved only as a hash, and asked for when a PIN reset is started ("Forgot the PIN?").
 */
export function RecoveryAnswerField() {
  const t = useT()
  const { settings, updateSettings } = useStudio()
  const [typed, setTyped] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const ok = normalizeAnswer(typed).length >= MIN_ANSWER
  const save = async () => {
    setSaving(true)
    const recoveryAnswer = await makePin(normalizeAnswer(typed))
    updateSettings((s) => ({ ...s, recoveryAnswer }))
    setSaving(false)
    setSaved(true)
    setTyped('')
  }
  return (
    <form
      className="recovery-form recovery-answer"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) void save()
      }}
    >
      <label className="field">
        <span>{t.recovery.answerLabel}</span>
        <input value={typed} autoComplete="off" spellCheck={false} placeholder={t.recovery.answerPlaceholder} onChange={(e) => (setTyped(e.target.value), setSaved(false))} />
      </label>
      <small className="muted">{t.recovery.answerNote}</small>
      <button type="submit" className={settings.recoveryAnswer ? 'secondary' : ''} disabled={!ok || saving}>
        {settings.recoveryAnswer ? t.recovery.answerChange : t.recovery.answerSave}
      </button>
      {(saved || settings.recoveryAnswer) && (
        <p className="setup-check" role="status">
          <Emoji name="sparkles" size={24} /> {t.recovery.answerSaved}
        </p>
      )}
    </form>
  )
}
