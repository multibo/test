import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Icon } from './icons'
import { useI18n } from '@/lib/i18n'

/** Code entry for /verify: anyone holding a pOS receipt can check it's genuine. */
export function VerifyForm({ initial = '', autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [code, setCode] = useState(initial)
  const clean = code.replace(/[^a-z0-9]/gi, '').toUpperCase()
  const valid = clean.length >= 6 && clean.length <= 20
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) navigate({ to: '/verify/$code', params: { code: clean } })
      }}
    >
      <div className="list">
        <div className="field stack">
          <label htmlFor="verify-code">{t('Verification code on the receipt')}</label>
          <input
            id="verify-code"
            className="verify-code-input"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder={t('e.g. {code}', { code: '7KQ2M9XHPA' })}
            maxLength={24}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus={autoFocus}
          />
        </div>
      </div>
      <button className="btn mt16" type="submit" disabled={!valid}>
        <Icon name="shield" /> {t('Check receipt')}
      </button>
    </form>
  )
}
