import { useState } from 'react'
import { moveItemToSprint, deleteBacklogItem } from '../services/backlogApi'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'

const TYPE_CFG = {
  story: { icon:'📖', color:'#5b8fff', label:'Story' },
  bug:   { icon:'🐛', color:'#ff5470', label:'Bug'   },
  task:  { icon:'✓',  color:'#8891b0', label:'Task'  },
  epic:  { icon:'⚡', color:'#ffb547', label:'Epic'  },
}
const PRI_CFG = {
  low:    { color:'#8891b0', icon:'▼', label:'Low'    },
  medium: { color:'#ffb547', icon:'◆', label:'Medium' },
  high:   { color:'#ff5470', icon:'▲', label:'High'   },
}

export default function BacklogItemRow({ item, sprints, onRefresh, onEdit, isDragging, onDragStart, onDragEnd, canManage = true }) {
  const { toast } = useToast()
  const confirm   = useConfirm()
  const type = TYPE_CFG[item.item_type] || TYPE_CFG.task
  const pri  = PRI_CFG[item.priority]   || PRI_CFG.medium
  const [moving, setMoving] = useState(false)

  const handleMove = async (sprintId) => {
    if (!canManage) { toast('Solo el propietario puede organizar el backlog.', 'warn'); return }
    setMoving(true)
    try {
      await moveItemToSprint(item.id, sprintId === '' ? null : Number(sprintId))
      toast(sprintId === '' ? 'Moved to backlog' : 'Moved to sprint')
      onRefresh()
    }
    catch (e) { toast(e.message, 'error') }
    finally { setMoving(false) }
  }

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!canManage) { toast('Solo el propietario puede administrar el backlog.', 'warn'); return }
    const ok = await confirm({
      title: 'Delete item',
      message: `Delete "${item.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try { await deleteBacklogItem(item.id); toast('Item deleted'); onRefresh() }
    catch (e) { toast(e.message, 'error') }
  }

  const labels = item.labels ? item.labels.split(',').map(l => l.trim()).filter(Boolean) : []

  return (
    <div
      draggable={canManage}
      onDragStart={canManage ? onDragStart : undefined}
      onDragEnd={canManage ? onDragEnd : undefined}
      style={{
        display:'flex', alignItems:'center', gap:12, padding:'11px 16px',
        borderBottom:'1px solid var(--border)', background:'var(--bg-card)',
        cursor: canManage ? 'grab' : 'default', transition:'background .15s',
        opacity: isDragging ? .4 : 1,
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-card)'}
    >
      {/* drag handle */}
      <span aria-hidden="true" style={{ color:'var(--text-3)', fontSize:14, cursor:'grab', flexShrink:0 }}>⠿</span>

      {/* type icon */}
      <span title={type.label} style={{ fontSize:16, flexShrink:0 }}>{type.icon}</span>

      {/* title */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:14, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom: labels.length ? 4 : 0 }}>
          {item.title}
        </div>
        {labels.length > 0 && (
          <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
            {labels.map(l => (
              <span key={l} style={{ fontSize:10, padding:'1px 7px', borderRadius:4, background:'rgba(124,109,250,.12)', color:'var(--accent)', fontWeight:600 }}>{l}</span>
            ))}
          </div>
        )}
      </div>

      {/* story points */}
      {item.story_points != null && (
        <span style={{ fontSize:12, minWidth:28, textAlign:'center', padding:'3px 8px', borderRadius:7, background:'var(--bg-input)', color:'var(--text-2)', fontWeight:700, flexShrink:0 }}>
          {item.story_points}
        </span>
      )}

      {/* priority */}
      <span title={`Priority: ${pri.label}`} style={{ color:pri.color, fontSize:13, flexShrink:0 }}>{pri.icon}</span>

      {/* sprint selector */}
      <select
        value={item.sprint_id || ''}
        onChange={e => handleMove(e.target.value)}
        disabled={moving || !canManage}
        onClick={e => e.stopPropagation()}
        aria-label={`Sprint for ${item.title}`}
        style={{ fontSize:12, padding:'4px 8px', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:7, color:'var(--text-2)', cursor:'pointer', maxWidth:130 }}>
        <option value="">Backlog</option>
        {sprints.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>

      {/* actions */}
      {canManage && (
        <>
          <button type="button" onClick={e => { e.stopPropagation(); onEdit(item) }}
            aria-label={`Edit ${item.title}`}
            style={{ background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', fontSize:15, padding:'2px 5px', transition:'color .15s', flexShrink:0 }}
            onMouseEnter={e => e.target.style.color = 'var(--accent)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-3)'}>✎</button>
          <button type="button" onClick={handleDelete}
            aria-label={`Delete ${item.title}`}
            style={{ background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', fontSize:15, padding:'2px 5px', transition:'color .15s', flexShrink:0 }}
            onMouseEnter={e => e.target.style.color = 'var(--red)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-3)'}>✕</button>
        </>
      )}
    </div>
  )
}
