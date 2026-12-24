import { useState } from 'react'
import { moveItemToSprint, deleteBacklogItem } from '../services/backlogApi'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'
import Icon from '../components/ui/Icon'

const TYPE_CFG = {
  story: { icon:'book', color:'var(--accent)', label:'Story' },
  bug:   { icon:'bug',  color:'var(--red)',    label:'Bug'   },
  task:  { icon:'check',color:'var(--text-2)', label:'Task'  },
  epic:  { icon:'flag', color:'var(--amber)',  label:'Epic'  },
}
const PRI_CFG = {
  low:    { color:'var(--text-2)', icon:'arrowDown', label:'Low'    },
  medium: { color:'var(--amber)',  icon:'minus',     label:'Medium' },
  high:   { color:'var(--red)',    icon:'arrowUp',   label:'High'   },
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
      className={`backlog-row ${isDragging ? 'dragging' : ''}`}
      style={{ cursor: canManage ? 'grab' : 'default' }}>

      {/* drag handle */}
      <span aria-hidden="true" style={{ color:'var(--text-3)', cursor:'grab', display:'flex' }}>
        <Icon name="grip" size={15} />
      </span>

      {/* type icon */}
      <span title={type.label} style={{ color:type.color, display:'flex' }}>
        <Icon name={type.icon} size={15} />
      </span>

      {/* title */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:13.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom: labels.length ? 4 : 0 }}>
          {item.title}
        </div>
        {labels.length > 0 && (
          <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
            {labels.map(l => <span key={l} className="tag-pill">{l}</span>)}
          </div>
        )}
      </div>

      {/* story points */}
      {item.story_points != null && (
        <span className="pts-pill">{item.story_points}</span>
      )}

      {/* priority */}
      <span title={`Priority: ${pri.label}`} style={{ color:pri.color, display:'flex' }}><Icon name={pri.icon} size={13} /></span>

      {/* sprint selector */}
      <select
        className="input col-hide-mobile"
        value={item.sprint_id || ''}
        onChange={e => handleMove(e.target.value)}
        disabled={moving || !canManage}
        onClick={e => e.stopPropagation()}
        aria-label={`Sprint for ${item.title}`}
        style={{ padding:'4px 7px', fontSize:12, cursor:'pointer', maxWidth:130 }}>
        <option value="">Backlog</option>
        {sprints.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>

      {/* actions */}
      {canManage && (
        <div style={{ display:'flex', gap:2, justifyContent:'flex-end' }}>
          <button type="button" onClick={e => { e.stopPropagation(); onEdit(item) }}
            aria-label={`Edit ${item.title}`} className="icon-btn"
            onMouseEnter={e => e.target.style.color = 'var(--accent)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-3)'}>
            <Icon name="edit" size={14} />
          </button>
          <button type="button" onClick={handleDelete}
            aria-label={`Delete ${item.title}`} className="icon-btn"
            onMouseEnter={e => e.target.style.color = 'var(--red)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-3)'}>
            <Icon name="trash" size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
