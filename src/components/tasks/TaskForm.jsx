import { useEffect, useState } from 'react'
import { createTask, updateTask, getTeamMembers, getTeamProjects } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import Spinner from '../ui/Spinner'
import Icon from '../ui/Icon'

export default function TaskForm({ task, teams = [], onClose, onSave }) {
  const { toast } = useToast()
  const { userId } = useAuth()
  const [loading, setLoading] = useState(false)
  const [members, setMembers] = useState([])
  const [projects, setProjects] = useState([])
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [form, setForm] = useState({
    title:       task?.title       || '',
    description: task?.description || '',
    status:      task?.status      || 'todo',
    priority:    task?.priority    || 'medium',
    team_id:     task?.team_id     || '',
    project_id:  task?.project_id  || '',
    assigned_to: task?.assigned_to || '',
    due_date:    task?.due_date ? String(task.due_date).split('T')[0] : '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const selectedTeam = teams.find(t => String(t.id) === String(form.team_id))
  const isTeamOwner = form.team_id ? selectedTeam?.owner_id === userId : true
  const editingTeamTask = Boolean(task?.id && task?.team_id)
  const memberRestricted = Boolean(form.team_id) && !isTeamOwner
  // Miembro editando tarea de equipo: solo contenido/estado; relaciones bloqueadas.
  const canEditRelations = !editingTeamTask || isTeamOwner

  // Carga miembros y proyectos del equipo seleccionado.
  useEffect(() => {
    const teamId = form.team_id
    if (!teamId) {
      setMembers([])
      setProjects([])
      setLoadingMeta(false)
      return
    }

    let cancelled = false
    setLoadingMeta(true)
    Promise.all([
      getTeamMembers(teamId).catch(() => []),
      getTeamProjects(teamId).catch(() => []),
    ])
      .then(([nextMembers, nextProjects]) => {
        if (cancelled) return
        setMembers(nextMembers || [])
        setProjects(nextProjects || [])
      })
      .finally(() => { if (!cancelled) setLoadingMeta(false) })

    return () => { cancelled = true }
  }, [form.team_id])

  const handleTeamChange = (value) => {
    // Al cambiar de equipo, proyecto y asignado dejan de ser válidos.
    setForm(f => ({ ...f, team_id: value, project_id: '', assigned_to: '' }))
  }

  // Miembros solo pueden asignarse la tarea a sí mismos.
  const assigneeOptions = (form.team_id && !isTeamOwner)
    ? members.filter(m => m.id === userId)
    : members

  const handleSave = async () => {
    if (!form.title.trim()) { toast('Title is required', 'warn'); return }
    setLoading(true)
    try {
      const payload = {
        title:       form.title.trim(),
        description: form.description,
        status:      form.status,
        priority:    form.priority,
        due_date:    form.due_date    || null,
      }
      // Un miembro no puede enviar relaciones: el backend las rechaza.
      if (!editingTeamTask || isTeamOwner) {
        payload.team_id     = form.team_id     ? Number(form.team_id)     : null
        payload.project_id  = form.project_id  ? Number(form.project_id)  : null
        payload.assigned_to = form.assigned_to ? Number(form.assigned_to) : null
      }
      if (task?.id) { await updateTask(task.id, payload); toast('Task updated!') }
      else          { await createTask(payload);           toast('Task created!') }
      onSave()
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  return (
    <form
      onSubmit={e => { e.preventDefault(); handleSave() }}
      style={{ display:'flex', flexDirection:'column', gap:16 }}>

      <div>
        <label className="label" htmlFor="task-title">Title *</label>
        <input id="task-title" className="input" autoFocus placeholder="e.g. Implement login page"
          value={form.title} onChange={e=>set('title',e.target.value)} required />
      </div>

      <div>
        <label className="label" htmlFor="task-description">Description</label>
        <textarea id="task-description" className="input" rows={3} placeholder="What needs to be done?"
          value={form.description} onChange={e=>set('description',e.target.value)}
          style={{ resize:'vertical', minHeight:72 }} />
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div>
          <label className="label" htmlFor="task-status">Status</label>
          <select id="task-status" className="input" value={form.status} onChange={e=>set('status',e.target.value)}>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-priority">Priority</label>
          <select id="task-priority" className="input" value={form.priority} onChange={e=>set('priority',e.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      {editingTeamTask && !isTeamOwner && (
        <div className="info-box" style={{ display:'flex', alignItems:'flex-start', gap:8 }}>
          <Icon name="info" size={14} style={{ color:'var(--violet)', marginTop:1 }} />
          <span>You can edit the content and status of tasks assigned to you. Team and assignee are managed by the team owner.</span>
        </div>
      )}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div>
          <label className="label" htmlFor="task-team">Team</label>
          <select id="task-team" className="input" value={form.team_id} onChange={e=>handleTeamChange(e.target.value)} disabled={!canEditRelations}>
            <option value="">No Team</option>
            {teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-project">Project</label>
          <select id="task-project" className="input" value={form.project_id}
            onChange={e=>set('project_id', e.target.value)}
            disabled={!canEditRelations || !form.team_id || loadingMeta || projects.length === 0}>
            <option value="">
              {!form.team_id ? 'Select a team first' : projects.length === 0 ? 'No projects' : 'No Project'}
            </option>
            {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        <div>
          <label className="label" htmlFor="task-assignee">Assign To</label>
          <select id="task-assignee" className="input" value={form.assigned_to}
            onChange={e=>set('assigned_to', e.target.value)}
            disabled={!canEditRelations || !form.team_id || loadingMeta}>
            <option value="">{!form.team_id ? 'Select a team first' : (memberRestricted ? 'Unassigned / me' : 'Unassigned')}</option>
            {assigneeOptions.map(m=><option key={m.id} value={m.id}>{m.username}{m.id===userId?' (you)':''}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-due-date">Due Date</label>
          <input id="task-due-date" className="input" type="date" value={form.due_date}
            onChange={e=>set('due_date',e.target.value)} />
        </div>
      </div>

      <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:6 }}>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Spinner size={16} color="#fff" /> : task?.id ? 'Save Changes' : 'Create Task'}
        </button>
      </div>
    </form>
  )
}
