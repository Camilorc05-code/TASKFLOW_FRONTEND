import { useState } from 'react'
import { updateSprint, deleteSprint } from '../services/backlogApi'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'
import Icon from '../components/ui/Icon'

const STATUS_CFG = {
  planning:  { label: 'Planning',   color: 'var(--text-2)', bg: 'var(--surface-elev)', border: 'var(--border)' },
  active:    { label: 'Active',     color: 'var(--green)',  bg: 'var(--green-soft)',   border: 'var(--green-border)' },
  completed: { label: 'Completed',  color: 'var(--violet)', bg: 'var(--violet-soft)',  border: 'rgba(156,134,245,.28)' },
}

export default function SprintCard({ sprint, items, onRefresh, onSelectSprint, selected, canManage = true }) {
  const { toast } = useToast()
  const confirm   = useConfirm()
  const cfg  = STATUS_CFG[sprint.status] || STATUS_CFG.planning
  const done = items.filter(i => i.status === 'done').length
  const pct  = items.length ? Math.round(done / items.length * 100) : 0
  const pts  = items.reduce((s, i) => s + (i.story_points || 0), 0)
  const [busy, setBusy] = useState(false)

  const handleDelete = async () => {
    if (!canManage) { toast('Solo el propietario puede administrar sprints.', 'warn'); return }
    const ok = await confirm({
      title: 'Delete sprint',
      message: `Delete "${sprint.name}"? Items will return to the backlog.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try { await deleteSprint(sprint.id); toast('Sprint deleted'); onRefresh() }
    catch (e) { toast(e.message, 'error') }
    finally { setBusy(false) }
  }

  const handleToggleStatus = async () => {
    if (!canManage) { toast('Solo el propietario puede administrar sprints.', 'warn'); return }
    const next = sprint.status === 'planning' ? 'active' : sprint.status === 'active' ? 'completed' : 'planning'
    setBusy(true)
    try {
      await updateSprint(sprint.id, { status: next })
      toast(next === 'active' ? 'Sprint started' : next === 'completed' ? 'Sprint completed' : 'Sprint reopened')
      onRefresh()
    }
    catch (e) { toast(e.message, 'error') }
    finally { setBusy(false) }
  }

  const select = () => onSelectSprint(selected ? null : sprint.id)

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${sprint.name} sprint, ${cfg.label}, ${items.length} items, ${pct}% complete`}
      onClick={select}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select() }
      }}
      className="card a-fadeup"
      style={{
        cursor:'pointer', padding:'17px 18px', opacity: busy ? .6 : 1,
        borderColor: selected ? 'var(--accent)' : 'var(--border)',
        background: selected ? 'var(--surface-elev)' : 'var(--surface)',
        boxShadow: selected ? '0 0 0 3px var(--accent-soft)' : 'var(--shadow-sm)',
      }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:12 }}>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:5, flexWrap:'wrap' }}>
            <h3 style={{ fontSize:14.5, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{sprint.name}</h3>
            <span className="badge" style={{ background:cfg.bg, color:cfg.color, border:`1px solid ${cfg.border}` }}>
              {cfg.label}
            </span>
          </div>
          {sprint.goal && <p style={{ fontSize:12.5, color:'var(--text-2)', lineHeight:1.5, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>{sprint.goal}</p>}
        </div>
        {canManage && (
          <div style={{ display:'flex', gap:6, marginLeft:10, flexShrink:0, alignItems:'center' }}>
            {sprint.status !== 'completed' && (
              <button type="button" onClick={e => { e.stopPropagation(); handleToggleStatus() }}
                disabled={busy}
                className="badge"
                aria-label={sprint.status === 'planning' ? `Start ${sprint.name}` : `Complete ${sprint.name}`}
                style={{
                  padding:'5px 9px', cursor:'pointer', fontFamily:'inherit',
                  background: sprint.status==='planning' ? 'var(--green-soft)' : 'var(--surface-elev)',
                  color: sprint.status==='planning' ? 'var(--green)' : 'var(--text-2)',
                  border:`1px solid ${sprint.status==='planning' ? 'var(--green-border)' : 'var(--border)'}`,
                }}>
                <Icon name={sprint.status === 'planning' ? 'play' : 'check'} size={11} />
                {sprint.status === 'planning' ? 'Start' : 'Complete'}
              </button>
            )}
            <button type="button" onClick={e => { e.stopPropagation(); handleDelete() }}
              disabled={busy}
              aria-label={`Delete ${sprint.name}`}
              className="icon-btn"
              onMouseEnter={e => e.target.style.color = 'var(--red)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-3)'}>
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Dates */}
      {(sprint.start_date || sprint.end_date) && (
        <div style={{ display:'flex', gap:14, fontSize:12, color:'var(--text-2)', marginBottom:11 }}>
          {sprint.start_date && <span style={{ display:'inline-flex',alignItems:'center',gap:5 }}><Icon name="calendar" size={12} /> {formatShort(sprint.start_date)}</span>}
          {sprint.end_date   && <span style={{ display:'inline-flex',alignItems:'center',gap:5 }}><Icon name="flag" size={12} /> {formatShort(sprint.end_date)}</span>}
        </div>
      )}

      {/* Stats row */}
      <div style={{ display:'flex', gap:14, fontSize:12, color:'var(--text-2)', marginBottom:12 }}>
        <span style={{ display:'inline-flex',alignItems:'center',gap:5 }}><Icon name="layers" size={12} /> {`${items.length} items`}</span>
        <span style={{ display:'inline-flex',alignItems:'center',gap:5 }}><Icon name="check" size={12} /> {`${done} done`}</span>
        {pts > 0 && <span style={{ display:'inline-flex',alignItems:'center',gap:5 }}><Icon name="bolt" size={12} /> {`${pts} pts`}</span>}
      </div>

      {/* Progress */}
      {items.length > 0 && (
        <>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:12 }}>
            <span style={{ color:'var(--text-2)' }}>Progress</span>
            <span style={{ fontWeight:600, color: pct === 100 ? 'var(--green)' : 'var(--text)' }}>{`${pct}%`}</span>
          </div>
          <div className="progress-track" style={{ height:5 }}>
            <div className="progress-fill" style={{ width:`${pct}%`, background: pct === 100 ? 'var(--green)' : undefined }} />
          </div>
        </>
      )}
    </div>
  )
}

// Las fechas llegan como "YYYY-MM-DD"; parsearlas como locales evita el
// desfase de un día en zonas horarias negativas.
function formatShort(value) {
  if (!value) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value))
  const date = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month:'short', day:'numeric' })
}
