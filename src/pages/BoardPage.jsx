import { useState } from 'react'
import { updateTask, deleteTask } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'
import { useAuth } from '../context/AuthContext'
import { useTasks } from '../hooks/useTasks'
import { useTeams } from '../hooks/useTeams'
import { STATUS_CONFIG } from '../utils/constants'
import KanbanColumn from '../components/board/KanbanColumn'
import Modal from '../components/ui/Modal'
import TaskForm from '../components/tasks/TaskForm'
import Icon from '../components/ui/Icon'
import Spinner from '../components/ui/Spinner'

export default function BoardPage() {
  const { toast } = useToast()
  const confirm   = useConfirm()
  const { userId } = useAuth()
  const { tasks, loading, error, refresh } = useTasks()
  const { teams } = useTeams()
  const [dragTask, setDragTask]         = useState(null)
  const [editTask, setEditTask]         = useState(null)
  const [showCreate, setShowCreate]     = useState(false)
  const [createStatus, setCreateStatus] = useState('todo')

  const teamById = Object.fromEntries(teams.map(t => [t.id, t]))
  const canManageTask = (task) => {
    if (!task) return false
    if (task.team_id == null) return task.owner_id === userId
    const team = teamById[task.team_id]
    if (team && team.owner_id === userId) return true
    return task.assigned_to === userId
  }

  const byStatus = s => tasks.filter(t => t.status === s)

  const moveTask = async (task, status) => {
    if (!task || task.status === status) return
    if (!canManageTask(task)) { toast('You can only update tasks assigned to you.', 'warn'); return }
    try {
      // Solo enviamos el campo que cambia; el backend conserva el resto.
      await updateTask(task.id, { status })
      toast(`Moved to ${STATUS_CONFIG[status].label}`)
      refresh()
    } catch (e) { toast(e.message, 'error') }
  }

  const handleDrop = async (status) => {
    const task = dragTask
    setDragTask(null)
    await moveTask(task, status)
  }

  const handleStatusChange = (task, status) => moveTask(task, status)

  const handleDelete = async (id) => {
    const task = tasks.find(t => t.id === id)
    if (!canManageTask(task)) { toast('You can only delete tasks assigned to you.', 'warn'); return }
    const ok = await confirm({
      title: 'Delete task',
      message: task ? `Delete "${task.title}"? This cannot be undone.` : 'Delete this task? This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try { await deleteTask(id); toast('Task deleted'); refresh() }
    catch (e) { toast(e.message, 'error') }
  }

  if (loading) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
      <Spinner size={44} /><p style={{ color:'var(--text-2)' }}>Loading board...</p>
    </div>
  )

  return (
    <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>

      {/* Header */}
      <div className="page-header" style={{ padding:'20px 28px 16px', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:'1px solid var(--border)', background:'var(--sidebar-bg)', flexShrink:0 }}>
        <div>
          <div className="eyebrow a-fadein" style={{ marginBottom:6, display:'flex', alignItems:'center', gap:7 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Workflow board
          </div>
          <h1 className="a-slidel page-title">Board</h1>
          <p className="page-subtitle">{`${tasks.length} task${tasks.length === 1 ? '' : 's'} · drag or use the status selector to move cards`}</p>
        </div>
        <button className="btn-primary a-slider" onClick={() => { setCreateStatus('todo'); setShowCreate(true) }} style={{ flexShrink:0 }}>
          <Icon name="plus" size={15} /> New Task
        </button>
      </div>

      {error && (
        <div role="alert" className="alert-box" style={{ margin:'12px 24px 0' }}>
          <Icon name="alert" size={16} /> {error} <button type="button" className="btn-ghost" onClick={refresh} style={{ marginLeft:'auto', fontSize:12 }}>Retry</button>
        </div>
      )}

      {/* Columnas — scroll horizontal en móvil */}
      <div className="kanban-board" style={{ flex:1, display:'flex', gap:16, padding:'18px 24px', overflowX:'auto', overflowY:'hidden', WebkitOverflowScrolling:'touch' }}>
        {Object.keys(STATUS_CONFIG).map((status, i) => (
          <div key={status} className="kanban-col-wrap" style={{ animationDelay:`${.08*i}s` }}>
            <KanbanColumn
              status={status}
              tasks={byStatus(status)}
              onEdit={setEditTask}
              onDelete={handleDelete}
              onDrop={handleDrop}
              onDragStart={setDragTask}
              onStatusChange={handleStatusChange}
              canManageTask={canManageTask}
              onAddTask={s => { setCreateStatus(s); setShowCreate(true) }}
            />
          </div>
        ))}
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Task">
        <TaskForm teams={teams} task={{ status: createStatus }}
          onClose={() => setShowCreate(false)}
          onSave={() => { setShowCreate(false); refresh() }} />
      </Modal>
      <Modal open={!!editTask} onClose={() => setEditTask(null)} title="Edit Task">
        {editTask && <TaskForm teams={teams} task={editTask}
          onClose={() => setEditTask(null)}
          onSave={() => { setEditTask(null); refresh() }} />}
      </Modal>
    </div>
  )
}
