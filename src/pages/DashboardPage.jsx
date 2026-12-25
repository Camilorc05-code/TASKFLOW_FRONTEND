import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTasks } from '../hooks/useTasks'
import { useTeams } from '../hooks/useTeams'
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../utils/constants'
import { getGreeting, formatDate, isOverdue } from '../utils/helpers'
import StatCard from '../components/dashboard/StatCard'
import Icon from '../components/ui/Icon'
import Spinner from '../components/ui/Spinner'

const STATUS_ORDER = ['todo', 'in_progress', 'done']
const PRIORITY_ORDER = ['high', 'medium', 'low']

export default function DashboardPage() {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const { tasks, loading, error, refresh } = useTasks()
  const { teams } = useTeams()

  const stats = {
    total:      tasks.length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    done:       tasks.filter(t => t.status === 'done').length,
    high:       tasks.filter(t => t.priority === 'high' && t.status !== 'done').length,
  }
  const statusCounts = Object.fromEntries(
    STATUS_ORDER.map(s => [s, tasks.filter(t => t.status === s).length])
  )
  const priorityCounts = Object.fromEntries(
    PRIORITY_ORDER.map(p => [p, tasks.filter(t => t.priority === p && t.status !== 'done').length])
  )
  const openPriority = PRIORITY_ORDER.reduce((n, p) => n + priorityCounts[p], 0) || 1
  const rate   = stats.total ? Math.round(stats.done / stats.total * 100) : 0
  const recent = [...tasks].sort((a, b) => b.id - a.id).slice(0, 5)

  if (loading) return (
    <div className="center-loading" style={{ minHeight:'60vh' }}>
      <Spinner size={34} /><p>Loading workspace...</p>
    </div>
  )

  if (error) return (
    <div className="page-content" style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div className="empty-state a-scale" style={{ maxWidth:440 }}>
        <div className="empty-icon" style={{ color:'var(--red)', background:'var(--red-soft)', borderColor:'var(--red-border)' }}>
          <Icon name="alert" size={26} />
        </div>
        <h3 className="empty-title">Could not load workspace</h3>
        <p className="empty-desc">Could not load tasks: {error}</p>
        <button type="button" className="btn-primary" onClick={refresh}>
          <Icon name="refresh" size={14} /> Retry
        </button>
      </div>
    </div>
  )

  const circumference = 2 * Math.PI * 34

  return (
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding:'28px 32px' }}>

      {/* Header */}
      <div style={{ marginBottom:24, display:'flex', justifyContent:'space-between', alignItems:'flex-end', gap:16, flexWrap:'wrap' }}>
        <div>
          <div className="eyebrow a-fadein" style={{ marginBottom:8, display:'flex', alignItems:'center', gap:8 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Workspace overview
            <span style={{ color:'var(--border-2)' }}>·</span>
            {formatDate(new Date())}
          </div>
          <h1 className="a-slidel page-title">
            {getGreeting()}, {user}
          </h1>
          <p className="page-subtitle">
            {stats.inProgress > 0
              ? `${stats.inProgress} task${stats.inProgress > 1 ? 's' : ''} in progress.`
              : stats.total === 0
                ? 'No tasks yet. Create your first task to get started.'
                : 'All caught up.'}
          </p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/board')}>
          <Icon name="board" size={15} /> Open Board
        </button>
      </div>

      {/* Metrics */}
      <div className="stats-grid" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:18 }}>
        <StatCard label="Total"          value={stats.total}      color="var(--accent)" delay={.02}
          sub={`${stats.total - stats.done} open`} />
        <StatCard label="In Progress"    value={stats.inProgress} color="var(--accent)" delay={.05}
          sub={`${stats.total ? Math.round(stats.inProgress / stats.total * 100) : 0}% of all tasks`} />
        <StatCard label="Done"           value={stats.done}       color="var(--green)"  delay={.08}
          sub={`${rate}% completion rate`} />
        <StatCard label="High Priority"  value={stats.high}       color="var(--red)"    delay={.11}
          sub={stats.high > 0 ? 'Needs attention' : 'Nothing urgent'} />
      </div>

      {/* Overview + Recent tasks / Quick actions */}
      <div className="bottom-grid" style={{ display:'grid', gridTemplateColumns:'minmax(0,1fr) 300px', gap:18, alignItems:'start' }}>

        <div style={{ display:'flex', flexDirection:'column', gap:18, minWidth:0 }}>
          {/* Workflow analytics — derivado de tasks reales */}
          <section className="panel a-fadeup" style={{ animationDelay:'.14s' }}>
            <div className="panel-header">
              <div>
                <div className="panel-title"><Icon name="target" size={16} style={{ color:'var(--accent)' }} /> Overall Progress</div>
                <div className="panel-sub">Workflow distribution across {stats.total} task{stats.total !== 1 ? 's' : ''}</div>
              </div>
              <span className="badge" style={{ background:'var(--green-soft)', color:'var(--green)', border:'1px solid var(--green-border)', fontWeight:600 }}>
                {rate}% complete
              </span>
            </div>
            <div className="panel-body">
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:24, alignItems:'center' }}>
                <div>
                  <div className="stacked-bar" style={{ marginBottom:16 }} aria-label="Task status distribution">
                    {STATUS_ORDER.map(s => (
                      <div key={s} className="stacked-seg"
                        style={{ width:`${stats.total ? statusCounts[s] / stats.total * 100 : 0}%`, background:STATUS_CONFIG[s].dot }}
                        title={`${STATUS_CONFIG[s].label}: ${statusCounts[s]}`} />
                    ))}
                  </div>
                  <div className="chart-legend" style={{ marginBottom:14 }}>
                    {STATUS_ORDER.map(s => (
                      <span key={s} className="chart-legend-item">
                        <span className="badge-dot" style={{ background:STATUS_CONFIG[s].dot }} /> {STATUS_CONFIG[s].label}
                      </span>
                    ))}
                  </div>
                  {STATUS_ORDER.map(s => {
                    const pct = stats.total ? Math.round(statusCounts[s] / stats.total * 100) : 0
                    return (
                      <div key={s} className="chart-row">
                        <span style={{ fontSize:12, color:'var(--text-2)' }}>{STATUS_CONFIG[s].label}</span>
                        <div className="chart-track"><div className="chart-fill" style={{ width:`${pct}%`, background:STATUS_CONFIG[s].dot }} /></div>
                        <span style={{ fontSize:12, fontWeight:600, textAlign:'right', color:'var(--text)' }}>{statusCounts[s]}</span>
                      </div>
                    )
                  })}
                </div>

                <div style={{ display:'flex', alignItems:'center', gap:18, justifyContent:'center', flexWrap:'wrap' }}>
                  <div style={{ position:'relative', width:92, height:92, flexShrink:0 }}>
                    <svg width="92" height="92" viewBox="0 0 92 92" role="img" aria-label={`${rate}% completed`}>
                      <circle cx="46" cy="46" r="34" fill="none" stroke="var(--surface-input)" strokeWidth="8" />
                      <circle cx="46" cy="46" r="34" fill="none" stroke="var(--green)" strokeWidth="8"
                        strokeLinecap="round" strokeDasharray={`${rate / 100 * circumference} ${circumference}`}
                        transform="rotate(-90 46 46)" style={{ transition:'stroke-dasharray .4s ease' }} />
                    </svg>
                    <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
                      <span style={{ fontSize:20, fontWeight:650, letterSpacing:'-.03em' }}>{rate}%</span>
                      <span style={{ fontSize:9.5, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.06em' }}>Done</span>
                    </div>
                  </div>
                  <div style={{ minWidth:130, flex:1 }}>
                    <div className="eyebrow" style={{ marginBottom:10 }}>Open by priority</div>
                    {PRIORITY_ORDER.map(p => {
                      const cfg = PRIORITY_CONFIG[p]
                      const pct = Math.round(priorityCounts[p] / openPriority * 100)
                      return (
                        <div key={p} className="chart-row" style={{ gridTemplateColumns:'54px 1fr 22px', marginBottom:8 }}>
                          <span style={{ fontSize:11.5, color:'var(--text-2)', display:'inline-flex', alignItems:'center', gap:5 }}>
                            <Icon name={cfg.icon} size={11} style={{ color:cfg.color }} /> {cfg.label}
                          </span>
                          <div className="chart-track" style={{ height:6 }}><div className="chart-fill" style={{ width:`${pct}%`, background:cfg.color }} /></div>
                          <span style={{ fontSize:11.5, fontWeight:600, textAlign:'right' }}>{priorityCounts[p]}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Recent tasks — lista dentro de panel, sin tarjetas anidadas */}
          <section className="panel a-fadeup" style={{ animationDelay:'.17s' }}>
            <div className="panel-header">
              <div>
                <div className="panel-title"><Icon name="clock" size={16} style={{ color:'var(--accent)' }} /> Recent Tasks</div>
                <div className="panel-sub">Latest activity in your workspace</div>
              </div>
              <button className="link-btn" onClick={() => navigate('/tasks')}>
                View all <Icon name="arrowR" size={13} />
              </button>
            </div>
            {recent.length === 0 ? (
              <div className="panel-body">
                <div className="empty-state" style={{ padding:'32px 20px' }}>
                  <div className="empty-icon"><Icon name="tasks" size={24} /></div>
                  <h3 className="empty-title">No tasks yet</h3>
                  <p className="empty-desc">Create your first task to see recent activity here.</p>
                  <button className="btn-ghost" onClick={() => navigate('/board')}>Go to Board</button>
                </div>
              </div>
            ) : (
              <div>
                {recent.map((task, i) => {
                  const pri = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium
                  const sta = STATUS_CONFIG[task.status]     || STATUS_CONFIG.todo
                  const overdue = isOverdue(task.due_date, task.status)
                  return (
                    <div key={task.id} className="a-fadein" style={{
                      display:'flex',alignItems:'center',gap:12,padding:'11px 20px',
                      borderBottom: i < recent.length-1 ? '1px solid var(--border-subtle)' : 'none',
                      animationDelay:`${i*.03}s`, transition:'background-color .14s',
                    }}>
                      <span className="badge-dot" style={{ background:sta.dot }} />
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:13, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{task.title}</div>
                        <div style={{ fontSize:11, color:overdue ? 'var(--red)' : 'var(--text-3)' }}>
                          {task.due_date ? formatDate(task.due_date) : `#${task.id}`}{overdue ? ' · Overdue' : ''}
                        </div>
                      </div>
                      <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}` }}>
                        <Icon name={pri.icon} size={11} /> {pri.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        {/* Side column */}
        <div className="a-fadeup" style={{ animationDelay:'.2s', display:'flex', flexDirection:'column', gap:18 }}>
          <section className="panel">
            <div className="panel-header">
              <div className="panel-title"><Icon name="bolt" size={15} style={{ color:'var(--accent)' }} /> Quick Actions</div>
            </div>
            <div className="panel-body" style={{ padding:'12px 14px' }}>
              <div className="quick-actions">
                {[
                  { icon:'board',    label:'Board',    path:'/board'    },
                  { icon:'tasks',    label:'Tasks',    path:'/tasks'    },
                  { icon:'calendar', label:'Calendar', path:'/calendar' },
                  { icon:'teams',    label:'Teams',    path:'/teams'    },
                  { icon:'backlog',  label:'Backlog',  path:'/backlog'  },
                  { icon:'settings', label:'Settings', path:'/settings' },
                ].map(a => (
                  <button key={a.label} type="button" onClick={() => navigate(a.path)} className="quick-action-btn">
                    <Icon name={a.icon} size={15} /> <span style={{ flex:1 }}>{a.label}</span>
                    <Icon name="arrowR" size={13} style={{ color:'var(--text-3)' }} />
                  </button>
                ))}
              </div>
            </div>
          </section>

          {teams.length > 0 && (
            <section className="panel">
              <div className="panel-header">
                <div className="panel-title"><Icon name="users" size={15} style={{ color:'var(--accent)' }} /> My Teams</div>
                <button className="link-btn" onClick={() => navigate('/teams')}>View all</button>
              </div>
              <div className="panel-body" style={{ padding:'14px 18px' }}>
                {teams.slice(0,3).map(team => {
                  const tt  = tasks.filter(t => t.team_id === team.id)
                  const pct = tt.length ? Math.round(tt.filter(t=>t.status==='done').length/tt.length*100) : 0
                  return (
                    <div key={team.id} style={{ marginBottom:13 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:12 }}>
                        <span style={{ fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:1, marginRight:8 }}>{team.name}</span>
                        <span style={{ color:'var(--text-2)', flexShrink:0 }}>{pct}%</span>
                      </div>
                      <div className="progress-track" style={{ height:4 }}>
                        <div className="progress-fill" style={{ width:`${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
