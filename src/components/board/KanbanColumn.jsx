import { useState } from 'react'
import { STATUS_CONFIG } from '../../utils/constants'
import TaskCard from '../tasks/TaskCard'
import Icon from '../ui/Icon'

export default function KanbanColumn({ status, tasks, onEdit, onDelete, onDrop, onAddTask, onDragStart, onStatusChange, canManageTask }) {
  const [over, setOver] = useState(false)
  const cfg = STATUS_CONFIG[status]
  const labelId = `col-${status}-label`

  return (
    <section
      aria-labelledby={labelId}
      data-status={status}
      onDragOver={e=>{e.preventDefault();setOver(true)}}
      onDragLeave={()=>setOver(false)}
      onDrop={()=>{setOver(false);onDrop(status)}}
      className={`kanban-col ${over ? 'col-dragover' : ''}`}>
      <div className="col-head">
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span className="badge-dot" style={{ background:cfg.dot, width:8, height:8 }} />
            <span id={labelId} style={{ fontSize:11.5, fontWeight:600, textTransform:'uppercase', letterSpacing:'.06em', color:cfg.text }}>{cfg.label}</span>
          </div>
          <span className="col-count" style={{ color:cfg.text }}>{tasks.length}</span>
        </div>
      </div>

      <div style={{ flex:1, overflowY:'auto', padding:12, display:'flex', flexDirection:'column', gap:9 }}>
        {tasks.map(task => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            onStatusChange={onStatusChange}
            draggable={canManageTask ? canManageTask(task) : true}
            canManage={canManageTask ? canManageTask(task) : true}
            onDragStart={()=> (canManageTask ? canManageTask(task) : true) && onDragStart(task)}
          />
        ))}
        {tasks.length === 0 && (
          <div style={{ textAlign:'center', padding:'28px 12px', color:'var(--text-3)', fontSize:12.5, border:'1px dashed var(--border-2)', borderRadius:10, margin:4, display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
            <Icon name="grip" size={18} style={{ color:'var(--text-3)' }} />
            Drop tasks here
          </div>
        )}
      </div>

      <div style={{ padding:'8px 12px', borderTop:'1px solid var(--border)', background:'var(--surface-input)' }}>
        <button type="button" onClick={()=>onAddTask(status)} className="add-column-btn">
          <Icon name="plus" size={14} /> Add task to {cfg.label}
        </button>
      </div>
    </section>
  )
}
