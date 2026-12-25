import { PRIORITY_CONFIG, STATUS_CONFIG } from '../../utils/constants'
import { formatDate, isOverdue } from '../../utils/helpers'
import Icon from '../ui/Icon'

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, draggable, onDragStart, canManage = true }) {
  const pri = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium
  const sta = STATUS_CONFIG[task.status]     || STATUS_CONFIG.todo
  const overdue = isOverdue(task.due_date, task.status)

  return (
    <article draggable={draggable} onDragStart={onDragStart} className="task-card"
      style={{ cursor: draggable ? 'grab' : 'default', '--task-accent':pri.dot }}>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginBottom:8 }}>
        <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:10.5, color:'var(--text-3)', fontWeight:600, letterSpacing:'.04em' }}>
          <span style={{ color:pri.color, display:'inline-flex' }}><Icon name={pri.icon} size={11} /></span>
          #{task.id}
          <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}` }}>
            {pri.label}
          </span>
        </span>
        {canManage && (
          <div style={{ display:'flex', gap:2, flexShrink:0 }}>
            <button type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}
              className="icon-btn" onMouseEnter={e=>{e.currentTarget.style.color='var(--accent)';e.currentTarget.style.background='var(--accent-soft)'}}
              onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
              <Icon name="edit" size={14} />
            </button>
            <button type="button" onClick={() => onDelete(task.id)} aria-label={`Delete ${task.title}`}
              className="icon-btn" onMouseEnter={e=>{e.currentTarget.style.color='var(--red)';e.currentTarget.style.background='var(--red-soft)'}}
              onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
              <Icon name="trash" size={14} />
            </button>
          </div>
        )}
      </div>

      <h4 style={{ fontSize:13.5, fontWeight:600, lineHeight:1.45, color:'var(--text)', marginBottom: task.description ? 7 : 11 }}>{task.title}</h4>

      {task.description && (
        <p style={{ fontSize:12, color:'var(--text-2)', lineHeight:1.55, marginBottom:11, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
          {task.description}
        </p>
      )}

      <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', paddingTop:9, borderTop:'1px solid var(--border-subtle)' }}>
        {task.assigned_to && (
          <span className="badge" style={{ background:'var(--surface-input)', color:'var(--text-2)', border:'1px solid var(--border)' }}>
            <Icon name="user" size={11} /> #{task.assigned_to}
          </span>
        )}
        {task.due_date && (
          <span style={{ fontSize:11, color: overdue ? 'var(--red)' : 'var(--text-3)', fontWeight: overdue ? 600 : 400, marginLeft:'auto', display:'inline-flex', alignItems:'center', gap:4 }}>
            <Icon name="clock" size={12} /> {formatDate(task.due_date)}
          </span>
        )}
      </div>

      {onStatusChange && canManage && (
        <label style={{ display:'flex', alignItems:'center', gap:7, marginTop:10, paddingTop:9, borderTop:'1px solid var(--border)', fontSize:11, color:'var(--text-3)' }}>
          Move to
          <select
            value={task.status}
            aria-label={`Move ${task.title} to another column`}
            onChange={e => onStatusChange(task, e.target.value)}
            onClick={e => e.stopPropagation()}
            className="input" style={{ flex:1, padding:'4px 7px', fontSize:11, color:sta.text }}>
            {Object.entries(STATUS_CONFIG).map(([value, cfg]) => (
              <option key={value} value={value}>{cfg.label}</option>
            ))}
          </select>
        </label>
      )}
    </article>
  )
}
