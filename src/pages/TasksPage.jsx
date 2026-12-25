import { useState } from 'react'
import { deleteTask } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'
import { useAuth } from '../context/AuthContext'
import { useTasks } from '../hooks/useTasks'
import { useTeams } from '../hooks/useTeams'
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../utils/constants'
import { formatDate, isOverdue } from '../utils/helpers'
import Modal from '../components/ui/Modal'
import TaskForm from '../components/tasks/TaskForm'
import Spinner from '../components/ui/Spinner'
import Icon from '../components/ui/Icon'

export default function TasksPage() {
  const { toast }   = useToast()
  const confirm     = useConfirm()
  const { userId }  = useAuth()
  const { tasks, loading, error, refresh } = useTasks()
  const { teams }   = useTeams()
  const [filter, setFilter]         = useState({ status:'', priority:'', search:'' })
  const [editTask, setEditTask]     = useState(null)
  const [showCreate, setShowCreate] = useState(false)

  const teamById = Object.fromEntries(teams.map(t => [t.id, t]))
  const canManageTask = (task) => {
    if (!task) return false
    if (task.team_id == null) return task.owner_id === userId
    const team = teamById[task.team_id]
    if (team && team.owner_id === userId) return true
    return task.assigned_to === userId
  }

  const filtered = tasks.filter(t =>
    (!filter.status   || t.status   === filter.status) &&
    (!filter.priority || t.priority === filter.priority) &&
    (!filter.search   || t.title.toLowerCase().includes(filter.search.toLowerCase()))
  )

  const handleDelete = async (task) => {
    const ok = await confirm({
      title: 'Delete task',
      message: `Delete "${task.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try { await deleteTask(task.id); toast('Task deleted'); refresh() }
    catch (e) { toast(e.message, 'error') }
  }

  if (loading) return (
    <div className="center-loading">
      <Spinner size={34} /><p>Loading tasks...</p>
    </div>
  )

  return (
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding:'24px 28px' }}>

      <div className="page-header" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <div className="eyebrow a-fadein" style={{ marginBottom:7, display:'flex', alignItems:'center', gap:7 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Task management
          </div>
          <h1 className="a-slidel page-title">All Tasks</h1>
          <p className="page-subtitle">{`${filtered.length} of ${tasks.length} tasks`}</p>
        </div>
        <button className="btn-primary a-slider" onClick={() => setShowCreate(true)} style={{ flexShrink:0 }}>
          <Icon name="plus" size={15} /> New Task
        </button>
      </div>

      {error && (
        <div role="alert" className="alert-box" style={{ marginBottom:16 }}>
          <Icon name="alert" size={16} /> {error}
          <button type="button" className="btn-ghost" onClick={refresh} style={{ marginLeft:'auto', fontSize:12 }}>Retry</button>
        </div>
      )}

      {/* Filters */}
      <div className="filters-row">
        <div className="filter-search">
          <Icon name="search" size={15} />
          <input className="input" type="search" placeholder="Search tasks..." aria-label="Search tasks"
            value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))} />
        </div>
        <select className="input" aria-label="Filter by status" style={{ width:140, flexShrink:0 }} value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
          <option value="">All Status</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select className="input" aria-label="Filter by priority" style={{ width:140, flexShrink:0 }} value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        {(filter.status || filter.priority || filter.search) && (
          <button type="button" className="btn-ghost" onClick={() => setFilter({ status:'', priority:'', search:'' })} style={{ flexShrink:0 }} aria-label="Clear filters">
            <Icon name="close" size={13} /> Clear
          </button>
        )}
      </div>

      {/* Lista */}
      <div className="list-panel">

        {/* Cabecera — oculta en móvil */}
        <div className="tasks-table-header">
          <span>Task</span><span>Status</span><span>Priority</span><span>Due</span><span style={{ textAlign:'right' }}>Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon name="tasks" size={24} /></div>
            <p className="empty-title">{tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}</p>
            <p className="empty-desc">{tasks.length === 0 ? 'Create your first task to start tracking work.' : 'Try adjusting your filters.'}</p>
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Icon name="plus" size={14} /> Create Task
            </button>
          </div>
        ) : filtered.map((task, i) => {
          const sta = STATUS_CONFIG[task.status]     || STATUS_CONFIG.todo
          const pri = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium
          const overdue = isOverdue(task.due_date, task.status)
          return (
            <div key={task.id} className="task-table-row a-fadein" style={{ animationDelay:`${i*.02}s`, '--row-accent':pri.dot }}>

              {/* Title */}
              <div style={{ alignSelf:'center', minWidth:0 }}>
                <div className="task-title" style={{ fontSize:13.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{task.title}</div>
                {/* En móvil, status + priority aparecen debajo del título */}
                <div className="task-meta" style={{ display:'none', gap:6, marginTop:6, flexWrap:'wrap', alignItems:'center' }}>
                  <span className="badge" style={{ background:sta.badge, color:sta.text, border:`1px solid ${sta.border}` }}>
                    <span className="badge-dot" style={{ background:sta.dot }} /> {sta.label}
                  </span>
                  <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}` }}>
                    <Icon name={pri.icon} size={11} /> {pri.label}
                  </span>
                  {task.due_date && (
                    <span style={{ fontSize:11, color: overdue ? 'var(--red)' : 'var(--text-2)', display:'inline-flex',alignItems:'center',gap:4 }}>
                      <Icon name="clock" size={11} /> {formatDate(task.due_date)}
                    </span>
                  )}
                  {canManageTask(task) && (
                    <div style={{ display:'flex', gap:4, marginLeft:'auto' }}>
                      <button type="button" onClick={()=>setEditTask(task)} aria-label={`Edit ${task.title}`} className="icon-btn">
                        <Icon name="edit" size={14} />
                      </button>
                      <button type="button" onClick={()=>handleDelete(task)} aria-label={`Delete ${task.title}`} className="icon-btn">
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ alignSelf:'center' }}>
                <span className="badge" style={{ background:sta.badge, color:sta.text, border:`1px solid ${sta.border}` }}>
                  <span className="badge-dot" style={{ background:sta.dot }} /> {sta.label}
                </span>
              </div>
              <div style={{ alignSelf:'center' }}>
                <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}` }}>
                  <Icon name={pri.icon} size={11} /> {pri.label}
                </span>
              </div>
              <div style={{ alignSelf:'center', fontSize:12, color: overdue ? 'var(--red)' : 'var(--text-2)', fontWeight: overdue ? 600 : 400, display:'flex',alignItems:'center',gap:5 }}>
                {task.due_date && <Icon name="clock" size={12} />}
                {formatDate(task.due_date)}{overdue ? ' · Overdue' : ''}
              </div>
              <div style={{ alignSelf:'center', display:'flex', gap:4, justifyContent:'flex-end' }}>
                {canManageTask(task) && (
                  <>
                    <button type="button" onClick={()=>setEditTask(task)} aria-label={`Edit ${task.title}`} className="icon-btn"
                      onMouseEnter={e=>{e.currentTarget.style.color='var(--accent)';e.currentTarget.style.background='var(--accent-soft)'}}
                      onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
                      <Icon name="edit" size={14} />
                    </button>
                    <button type="button" onClick={()=>handleDelete(task)} aria-label={`Delete ${task.title}`} className="icon-btn"
                      onMouseEnter={e=>{e.currentTarget.style.color='var(--red)';e.currentTarget.style.background='var(--red-soft)'}}
                      onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
                      <Icon name="trash" size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Task">
        <TaskForm teams={teams} onClose={() => setShowCreate(false)} onSave={() => { setShowCreate(false); refresh() }} />
      </Modal>
      <Modal open={!!editTask} onClose={() => setEditTask(null)} title="Edit Task">
        {editTask && <TaskForm teams={teams} task={editTask} onClose={() => setEditTask(null)} onSave={() => { setEditTask(null); refresh() }} />}
      </Modal>
    </div>
  )
}
