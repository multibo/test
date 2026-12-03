import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import { Page } from '@/components/shell'
import { firstName } from '@/lib/format'
import { answer, assistantIdeas } from '@/lib/smart'
import { useTenantStore } from '@/lib/store'
import { askAssistant } from '@/lib/tenant.functions'

export const Route = createFileRoute('/_tenant/assistant')({
  component: Assistant,
})

type Msg = { from: 'me' | 'ai'; text: string }

function Assistant() {
  const { tenant, lease, charges, payments } = useTenantStore()
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: 'ai',
      text: `Hi ${firstName(tenant.fullName)}! I know your lease, rent ledger and repair requests for ${tenant.unitLabel}. Ask me anything about your tenancy.`,
    },
  ])
  const [q, setQ] = useState('')
  const [thinking, setThinking] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs, thinking])

  async function ask(text: string) {
    const t = text.trim()
    if (!t || thinking) return
    const history = [...msgs.slice(1), { from: 'me' as const, text: t }]
    setMsgs((m) => [...m, { from: 'me', text: t }])
    setQ('')
    setThinking(true)
    let reply: string
    try {
      reply = (await askAssistant({ data: { history: history.slice(-20) } })).text
    } catch {
      // Offline or the server is busy: answer from the data already on this phone.
      reply = answer(t, { charges, payments, lease, tenant })
    }
    setMsgs((m) => [...m, { from: 'ai', text: reply }])
    setThinking(false)
  }

  return (
    <Page title="pOS Assist" eyebrow="Your tenancy, answered" className="has-composer with-tabs">
      <div className="thread">
        <div className="bubble system">Answers come from your lease and ledger. For disputes, your owner has the final word.</div>
        {msgs.map((m, i) => (
          <div key={i} className={`bubble ${m.from === 'me' ? 'me' : 'ai'}`}>
            {m.from === 'ai' && (
              <span className="who">
                <Icon name="sparkle" style={{ width: 12, height: 12, display: 'inline', verticalAlign: '-1px' }} /> pOS Assist
              </span>
            )}
            {m.text}
          </div>
        ))}
        {thinking && (
          <div className="bubble ai typing" aria-label="Thinking">
            <i />
            <i />
            <i />
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="composer glass" style={{ flexDirection: 'column', alignItems: 'stretch', bottom: 'calc(var(--tabbar-h) + var(--safe-b) + 14px)', background: 'transparent', boxShadow: 'none', backdropFilter: 'none' }}>
        <div className="chips" style={{ margin: 0, padding: '0 0 8px' }}>
          {assistantIdeas.map((idea) => (
            <button key={idea} className="chip" onClick={() => void ask(idea)}>
              {idea}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div className="box">
            <textarea
              rows={1}
              placeholder="Ask about rent, deposit, receipts…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void ask(q)
                }
              }}
            />
          </div>
          <button className="circle-btn accent" aria-label="Ask" onClick={() => void ask(q)} disabled={!q.trim()} style={{ opacity: q.trim() ? 1 : 0.4, width: 44, height: 44 }}>
            <Icon name="send" />
          </button>
        </div>
      </div>
    </Page>
  )
}
