import { useState } from 'react'
import { createSprint, updateSprint } from '../services/backlogApi'
import Spinner from '../components/ui/Spinner'
import Icon from '../components/ui/Icon'

export default function SprintForm({ sprint, teams = [], onClose, onSave, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name:       sprint?.name       || '',
    goal:       sprint?.goal       || '',
    start_date: dateOnly(sprint?.start_date),
    end_date:   dateOnly(sprint?.end_date),
    team_id:    sprint?.team_id    || '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async (event) => {
    event?.preventDefault()
    setError('')
    if (!form.name.trim()) { toast('Sprint name is required', 'warn'); return }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError('End date cannot be before the start date.')
      return
    }
    setLoading(true)
    try {
      const payload = {
        ...form,
        name:       form.name.trim(),
        team_id:    form.team_id    ? Number(form.team_id)    : null,
        start_date: form.start_date || null,
        end_date:   form.end_date   || null,
      }
      if (sprint?.id) { await updateSprint(sprint.id, payload); toast('Sprint updated!') }
      else            { await createSprint(payload);             toast('Sprint created!') }
      onSave()
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div>
        <label className="label" htmlFor="sprint-name">Sprint Name *</label>
        <input id="sprint-name" className="input" placeholder="e.g. Sprint 1 — Auth & Onboarding" value={form.name}
          onChange={e => set('name', e.target.value)} autoFocus required />
      </div>
      <div>
        <label className="label" htmlFor="sprint-goal">Sprint Goal</label>
        <textarea id="sprint-goal" className="input" rows={2} placeholder="What do we want to achieve in this sprint?" value={form.goal}
          onChange={e => set('goal', e.target.value)} style={{ resize:'vertical' }} />
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        <div>
          <label className="label" htmlFor="sprint-start">Start Date</label>
          <input id="sprint-start" className="input" type="date" value={form.start_date} onChange={e => set('start_date', e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="sprint-end">End Date</label>
          <input id="sprint-end" className="input" type="date" value={form.end_date}
            onChange={e => set('end_date', e.target.value)}
            aria-invalid={!!error} aria-describedby={error ? 'sprint-date-error' : undefined} />
        </div>
      </div>
      {error && (
        <p id="sprint-date-error" role="alert" style={{ fontSize:12, color:'var(--red)', display:'flex',alignItems:'center',gap:6 }}>
          <Icon name="alert" size={12} /> {error}
        </p>
      )}
      {teams.length > 0 && (
        <div>
          <label className="label" htmlFor="sprint-team">Team</label>
          <select id="sprint-team" className="input" value={form.team_id} onChange={e => set('team_id', e.target.value)}>
            <option value="">No team</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      )}
      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Spinner size={16} color="#fff" /> : sprint?.id ? 'Save Sprint' : 'Create Sprint'}
        </button>
      </div>
    </form>
  )
}

// El input type="date" necesita "YYYY-MM-DD"; el backend puede devolver un
// timestamp completo, así que nos quedamos con la parte de la fecha.
function dateOnly(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}
