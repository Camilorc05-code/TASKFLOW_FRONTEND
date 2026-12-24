import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTasks } from '../hooks/useTasks'
import { useTeams } from '../hooks/useTeams'
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../utils/constants'
import { getGreeting, formatDate } from '../utils/helpers'
import StatCard from '../components/dashboard/StatCard'
import Icon from '../components/ui/Icon'
import Spinner from '../components/ui/Spinner'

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
  const rate   = stats.total ? Math.round(stats.done / stats.total * 100) : 0
  const recent = [...tasks].sort((a, b) => b.id - a.id).slice(0, 5)

  if (loading) return (
    <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
      <Spinner size={34} /><p style={{ color:'var(--text-2)', fontSize:13 }}>Loading workspace...</p>
    </div>
  )

  if (error) return (
    <div className="page-content" style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:14 }}>
      <div style={{ color:'var(--red)' }}><Icon name="alert" size={28} /></div>
      <p style={{ color:'var(--text-2)', fontSize:14 }}>Could not load tasks: {error}</p>
      <button type="button" className="btn-primary" onClick={refresh}>Retry</button>
    </div>
  )

  return (
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding:'28px 32px' }}>

      {/* Header */}
      <div style={{ marginBottom:26, display:'flex', justifyContent:'space-between', alignItems:'flex-end', gap:16, flexWrap:'wrap' }}>
        <div>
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
          <Icon name="plus" size={15} /> Open Board
        </button>
      </div>

      {/* Metrics */}
      <div className="stats-grid" style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:20 }}>
        <StatCard label="Total"          value={stats.total}      color="var(--accent)" delay={.03} />
        <StatCard label="In Progress"    value={stats.inProgress} color="var(--accent)" delay={.06} />
        <StatCard label="Done"           value={stats.done}       color="var(--green)"  delay={.09} />
        <StatCard label="High Priority"  value={stats.high}       color="var(--red)"    delay={.12} />
      </div>

      {/* Progress + Recent tasks */}
      <div className="bottom-grid" style={{ display:'grid', gridTemplateColumns:'minmax(0,1fr) 300px', gap:18, alignItems:'start' }}>

        <div style={{ display:'flex', flexDirection:'column', gap:18, minWidth:0 }}>
          {/* Overall progress */}
          <div className="card a-fadeup" style={{ animationDelay:'.15s', padding:'20px 22px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <div style={{ fontSize:14, fontWeight:600 }}>Overall Progress</div>
              <div style={{ fontSize:20, fontWeight:600, letterSpacing:'-.02em', color:'var(--green)' }}>{rate}%</div>
            </div>
            <div className="progress-track" style={{ height:7, marginBottom:14 }}>
              <div className="progress-fill" style={{ width:`${rate}%` }} />
            </div>
            <div style={{ display:'flex', gap:18, flexWrap:'wrap' }}>
              {Object.entries(STATUS_CONFIG).map(([s, cfg]) => (
                <div key={s} style={{ display:'flex', alignItems:'center', gap:7, fontSize:12, color:'var(--text-2)' }}>
                  <span className="badge-dot" style={{ background:cfg.dot }} />
                  {cfg.label}: <strong style={{ color:'var(--text)', fontWeight:600 }}>{tasks.filter(t => t.status === s).length}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Recent tasks — lista, no tarjetas */}
          <div className="card a-fadeup" style={{ animationDelay:'.18s', padding:'20px 22px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
              <h3 style={{ fontSize:14, fontWeight:600 }}>Recent Tasks</h3>
              <button className="link-btn" onClick={() => navigate('/tasks')}>
                View all <Icon name="arrowR" size={13} />
              </button>
            </div>
            {recent.length === 0 ? (
              <div style={{ textAlign:'center', padding:'32px 0', color:'var(--text-2)' }}>
                <div style={{ color:'var(--text-3)', marginBottom:10 }}><Icon name="tasks" size={28} /></div>
                <p style={{ fontSize:13, marginBottom:14 }}>No tasks yet.</p>
                <button className="btn-ghost" onClick={() => navigate('/board')}>Go to Board</button>
              </div>
            ) : recent.map((task, i) => {
              const pri = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium
              const sta = STATUS_CONFIG[task.status]     || STATUS_CONFIG.todo
              return (
                <div key={task.id} className="a-fadein" style={{
                  display:'flex',alignItems:'center',gap:12,padding:'11px 0',
                  borderBottom: i < recent.length-1 ? '1px solid var(--border)' : 'none',
                  animationDelay:`${i*.03}s`,
                }}>
                  <span className="badge-dot" style={{ background:sta.dot }} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{task.title}</div>
                    {task.due_date && <div style={{ fontSize:11, color:'var(--text-3)' }}>{formatDate(task.due_date)}</div>}
                  </div>
                  <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}` }}>
                    <Icon name={pri.icon} size={11} /> {pri.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Side column */}
        <div className="a-fadeup" style={{ animationDelay:'.2s', display:'flex', flexDirection:'column', gap:18 }}>
          <div className="card" style={{ padding:'20px' }}>
            <h3 style={{ fontSize:14, fontWeight:600, marginBottom:14 }}>Quick Actions</h3>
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
                  <Icon name={a.icon} size={15} /> {a.label}
                </button>
              ))}
            </div>
          </div>

          {teams.length > 0 && (
            <div className="card" style={{ padding:'20px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                <h3 style={{ fontSize:14, fontWeight:600 }}>My Teams</h3>
                <button className="link-btn" onClick={() => navigate('/teams')}>View all</button>
              </div>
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
          )}
        </div>
      </div>
    </div>
  )
}
