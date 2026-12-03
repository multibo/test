import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Icon } from '@/components/icons'
import { Field } from '@/components/owner/field'
import { UnitPill } from '@/components/owner/unit-status'
import { Empty, Page, Row, Section, Sheet } from '@/components/shell'
import { money } from '@/lib/format'
import { saveProperty } from '@/lib/owner.functions'
import { useOwner } from '@/lib/owner-store'
import { useAction } from '@/lib/use-action'

export const Route = createFileRoute('/owner/properties')({
  validateSearch: (s: Record<string, unknown>): { add?: boolean } => ({ add: s.add === true || s.add === 'true' ? true : undefined }),
  component: Properties,
})

type PropertyForm = { id?: string; name: string; address: string; caretakerName: string; caretakerPhone: string }
const BLANK: PropertyForm = { name: '', address: '', caretakerName: '', caretakerPhone: '' }

function Properties() {
  const { properties } = useOwner()
  const { add } = Route.useSearch()
  const navigate = useNavigate()
  const { run, busy } = useAction()
  const [editing, setEditing] = useState<PropertyForm | null>(null)

  useEffect(() => {
    if (add) {
      setEditing(BLANK)
      void navigate({ to: '/owner/properties', search: {}, replace: true })
    }
  }, [add, navigate])

  const set = (k: keyof PropertyForm) => (v: string) => setEditing((f) => (f ? { ...f, [k]: v } : f))

  async function save() {
    if (!editing) return
    const isNew = !editing.id
    const res = await run(() => saveProperty({ data: { ...editing, id: editing.id } }), { success: isNew ? 'Home added' : 'Saved', icon: 'home' })
    if (!res) return
    setEditing(null)
    if (isNew) void navigate({ to: '/owner/units/new', search: { propertyId: res.id } })
  }

  const totalRent = properties.flatMap((p) => p.units).reduce((s, u) => s + (u.tenant ? u.rent + u.maintenance : 0), 0)

  return (
    <Page
      title="Homes"
      eyebrow={properties.length ? `${properties.reduce((s, p) => s + p.units.length, 0)} flats · ${money(totalRent)} a month` : 'Your properties'}
      right={
        <button type="button" className="circle-btn accent" aria-label="Add a home" onClick={() => setEditing(BLANK)}>
          <Icon name="plus" />
        </button>
      }
    >
      {properties.length === 0 && (
        <Section>
          <div className="card">
            <Empty icon="home" title="No homes yet" text="Add the building or house first. Then add each flat or room you rent out, with its rent and lease.">
              <button className="btn md auto" onClick={() => setEditing(BLANK)}>
                <Icon name="plus" /> Add a home
              </button>
            </Empty>
          </div>
        </Section>
      )}

      {properties.map((p) => (
        <Section
          key={p.id}
          title={p.name}
          action={
            <button type="button" className="link" onClick={() => setEditing({ id: p.id, name: p.name, address: p.address, caretakerName: p.caretakerName, caretakerPhone: p.caretakerPhone })}>
              Edit
            </button>
          }
          footer={[p.address, p.caretakerName && `Caretaker: ${p.caretakerName}${p.caretakerPhone ? ` · ${p.caretakerPhone}` : ''}`].filter(Boolean).join(' · ') || undefined}
        >
          <div className="list">
            {p.units.map((u) => (
              <Row
                key={u.id}
                avatar={u.tenant?.name ?? u.label}
                title={u.label}
                sub={u.tenant ? `${u.tenant.name} · ${money(u.rent)}` : `Vacant · ${money(u.rent)}`}
                end={<UnitPill unit={u} />}
                chevron
                to={`/owner/units/${u.id}`}
              />
            ))}
            <Link to="/owner/units/new" search={{ propertyId: p.id }} className="row" style={{ textDecoration: 'none', color: 'var(--accent)' }}>
              <span className="icon-sq" style={{ background: 'var(--fill-3)', color: 'var(--accent)' }}>
                <Icon name="plus" />
              </span>
              <span className="grow title">Add a flat</span>
            </Link>
          </div>
        </Section>
      ))}

      <Sheet title={editing?.id ? 'Edit home' : 'Add a home'} open={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <>
            <Section footer="The caretaker’s name and number are shown to tenants for urgent repairs.">
              <div className="list">
                <Field id="p-name" label="Name" value={editing.name} onChange={set('name')} placeholder="e.g. Lotus Heights" maxLength={80} />
                <Field id="p-address" label="Address" value={editing.address} onChange={set('address')} placeholder="Area, city" maxLength={200} />
                <Field id="p-ct" label="Caretaker" value={editing.caretakerName} onChange={set('caretakerName')} placeholder="Optional" maxLength={80} />
                <Field id="p-ctp" label="Their phone" type="tel" inputMode="tel" value={editing.caretakerPhone} onChange={set('caretakerPhone')} placeholder="Optional" maxLength={20} />
              </div>
            </Section>
            <Section>
              <button className="btn" disabled={busy || editing.name.trim().length < 2} onClick={() => void save()}>
                {editing.id ? 'Save' : 'Add home, then its first flat'}
              </button>
            </Section>
          </>
        )}
      </Sheet>
    </Page>
  )
}
