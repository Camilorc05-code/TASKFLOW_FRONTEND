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
      onDragOver={e=>{e.preventDefault();setOver(true)}}
      onDragLeave={()=>setOver(false)}
      onDrop={()=>{setOver(false);onDrop(status)}}
      className={over ? 'col-dragover' : ''}
      style={{
        minWidth:290, maxWidth:360, flex:1, display:'flex', flexDirection:'column',
        background:'var(--surface)', borderRadius:14, border:'1px solid var(--border)',
        boxShadow:'var(--shadow-sm)', transition:'border-color .15s,background .15s',
        overflow:'hidden', animation:'fadeIn .2s ease',
      }}>
      <div style={{ padding:'14px 15px 12px', borderBottom:`1px solid ${cfg.border}`, background:cfg.badge }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span className="badge-dot" style={{ background:cfg.dot, width:8, height:8 }} />
            <span id={labelId} style={{ fontSize:11.5, fontWeight:600, textTransform:'uppercase', letterSpacing:'.06em', color:cfg.text }}>{cfg.label}</span>
          </div>
          <span style={{ background:'var(--surface-elev)', color:cfg.text, padding:'2px 9px', borderRadius:6, fontSize:11, fontWeight:600, border:`1px solid ${cfg.border}` }}>
            {tasks.length}
          </span>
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
          <div style={{ textAlign:'center', padding:'28px 12px', color:'var(--text-3)', fontSize:12.5, border:'1px dashed var(--border)', borderRadius:10, margin:4 }}>
            Drop tasks here
          </div>
        )}
      </div>

      <div style={{ padding:'8px 12px', borderTop:'1px solid var(--border)' }}>
        <button type="button" onClick={()=>onAddTask(status)} className="add-column-btn">
          <Icon name="plus" size={14} /> Add task to {cfg.label}
        </button>
      </div>
    </section>
  )
}
