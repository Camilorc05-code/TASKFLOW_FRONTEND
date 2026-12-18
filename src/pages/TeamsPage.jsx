import { useState, useEffect, useCallback } from 'react'
import { useToast } from '../context/ToastContext'
import { useConfirm } from '../context/ConfirmContext'
import { useTeams } from '../hooks/useTeams'
import { useTasks } from '../hooks/useTasks'
import { useAuth } from '../context/AuthContext'
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../utils/constants'
import { sameEmail } from '../utils/helpers'
import Modal   from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import Avatar  from '../components/ui/Avatar'
import {
  createTeam, deleteTeam,
  getTeamMembers, removeMember,
  getTeamInvites, cancelTeamInvite, inviteMember,
  getTeamProjects, createTeamProject,
} from '../services/api'

export default function TeamsPage() {
  const { toast }                         = useToast()
  const confirm                           = useConfirm()
  const { email, userId }                 = useAuth()
  const { teams, loading, error, refresh } = useTeams()
  const { tasks }                         = useTasks()
  const [selectedTeam, setSelectedTeam]   = useState(null)
  const [showCreate,   setShowCreate]     = useState(false)
  const [creating,     setCreating]       = useState(false)
  const [newTeam,      setNewTeam]        = useState({ name:'', description:'' })
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleting,      setDeleting]      = useState(false)

  const handleCreate = async (event) => {
    event?.preventDefault()
    if (!newTeam.name.trim()) { toast('Team name required', 'warn'); return }
    setCreating(true)
    try {
      await createTeam({ name: newTeam.name.trim(), description: newTeam.description })
      toast('Team created! 🎉')
      setShowCreate(false); setNewTeam({ name:'', description:'' }); refresh()
    } catch (e) { toast(e.message, 'error') }
    finally { setCreating(false) }
  }

  const handleDelete = async (team) => {
    setDeleting(true)
    try {
      await deleteTeam(team.id)
      toast(`Team "${team.name}" deleted`)
      setDeleteConfirm(null)
      if (selectedTeam?.id === team.id) setSelectedTeam(null)
      refresh()
    } catch (e) { toast(e.message, 'error') }
    finally { setDeleting(false) }
  }

  const handleRemoveMember = async (team, member) => {
    const isSelf = sameEmail(member.email, email)
    const ok = await confirm({
      title: isSelf ? 'Leave team' : 'Remove member',
      message: isSelf
        ? `Leave "${team.name}"? You will lose access to its tasks.`
        : `Remove ${member.username} from "${team.name}"?`,
      confirmLabel: isSelf ? 'Leave' : 'Remove',
      danger: true,
    })
    if (!ok) return false
    await removeMember(team.id, member.id)
    toast(isSelf ? 'You left the team' : 'Member removed')
    return true
  }

  return (
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding:'24px 28px' }}>
      <div className="page-header" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
        <div>
          <h1 className="a-slidel" style={{ fontSize:22, fontWeight:800, fontFamily:"'Syne',sans-serif", marginBottom:3 }}>Teams</h1>
          <p style={{ color:'var(--text-2)', fontSize:13 }}>{`${teams.length} team${teams.length!==1?'s':''}`}</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowCreate(true)} style={{ flexShrink:0 }}>+ Team</button>
      </div>

      {loading ? (
        <div className="team-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:160, borderRadius:16 }} />)}
        </div>
      ) : error ? (
        <div style={{ textAlign:'center', padding:'60px 20px', color:'var(--text-2)' }}>
          <p style={{ marginBottom:16, fontSize:14 }}>No se pudieron cargar los equipos: {error}</p>
          <button type="button" className="btn-primary" onClick={refresh}>Retry</button>
        </div>
      ) : teams.length === 0 ? (
        <div style={{ textAlign:'center', padding:'60px 20px', color:'var(--text-2)' }}>
          <div style={{ fontSize:56, marginBottom:16 }}>◎</div>
          <h3 style={{ fontSize:18, fontWeight:600, marginBottom:8, color:'var(--text)' }}>No teams yet</h3>
          <p style={{ marginBottom:24, fontSize:14 }}>Create a team and invite collaborators.</p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>Create First Team</button>
        </div>
      ) : (
        <div className="team-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {teams.map((team, i) => {
            const tt       = tasks.filter(t => t.team_id === team.id)
            const done     = tt.filter(t => t.status === 'done').length
            const progress = tt.length ? Math.round(done/tt.length*100) : 0
            return (
              <div key={team.id} className="card a-fadeup"
                style={{ animationDelay:`${.07*i}s`, cursor:'pointer', transition:'border-color .2s,box-shadow .2s,transform .22s', position:'relative' }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--accent)';e.currentTarget.style.boxShadow='0 0 40px var(--accent-glow)';e.currentTarget.style.transform='translateY(-3px)'}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.boxShadow='none';e.currentTarget.style.transform=''}}>
                {team.owner_id === userId && (
                <button type="button" onClick={e=>{e.stopPropagation();setDeleteConfirm(team)}} title="Delete team" aria-label={`Delete team ${team.name}`}
                  style={{ position:'absolute', top:14, right:14, background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', fontSize:17, padding:'3px 6px', borderRadius:6, transition:'all .15s', zIndex:1 }}
                  onMouseEnter={e=>{e.currentTarget.style.color='var(--red)';e.currentTarget.style.background='var(--red-glow)'}}
                  onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>🗑</button>
                )}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`View team ${team.name}`}
                  onClick={() => setSelectedTeam(team)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedTeam(team)
                    }
                  }}
                >
                  <div style={{ display:'flex', alignItems:'flex-start', gap:14, marginBottom:14, paddingRight:28 }}>
                    <div style={{ width:44, height:44, borderRadius:12, background:'linear-gradient(135deg,var(--accent),var(--teal))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>◎</div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <h3 style={{ fontSize:15, fontWeight:700, marginBottom:3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.name}</h3>
                      {team.description && <p style={{ fontSize:12, color:'var(--text-2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.description}</p>}
                    </div>
                  </div>
                  <div style={{ fontSize:12, color:'var(--text-2)', marginBottom:10 }}>{tt.length} tasks · {done} done</div>
                  <div className="progress-track" style={{ height:4, marginBottom:5 }}>
                    <div className="progress-fill" style={{ width:`${progress}%` }} />
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:12, color:'var(--text-2)' }}>{progress}% complete</span>
                    <span style={{ fontSize:12, color:'var(--accent)', fontWeight:500 }}>View →</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Team">
        <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div><label className="label" htmlFor="team-name">Team Name *</label>
            <input id="team-name" className="input" placeholder="e.g. Backend Team" autoFocus value={newTeam.name}
              onChange={e=>setNewTeam(f=>({...f,name:e.target.value}))} required /></div>
          <div><label className="label" htmlFor="team-description">Description</label>
            <textarea id="team-description" className="input" rows={3} placeholder="What does this team work on?" value={newTeam.description}
              onChange={e=>setNewTeam(f=>({...f,description:e.target.value}))} style={{ resize:'vertical' }}/></div>
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
            <button type="button" className="btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={creating}>{creating?<Spinner size={16} color="#fff"/>:'Create'}</button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Team" width={400}>
        {deleteConfirm && (
          <div>
            <div style={{ padding:'14px 16px', background:'rgba(255,84,112,.06)', border:'1px solid rgba(255,84,112,.2)', borderRadius:12, marginBottom:18 }}>
              <p style={{ fontSize:14, lineHeight:1.6, color:'var(--text-2)' }}>
                Delete <strong style={{ color:'var(--text)' }}>"{deleteConfirm.name}"</strong>? This removes all members and invitations.
                Its tasks are kept, but will no longer belong to a team.
                <strong style={{ color:'var(--red)', display:'block', marginTop:6 }}>This cannot be undone.</strong>
              </p>
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button className="btn-ghost" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)} disabled={deleting} style={{ padding:'10px 20px' }}>
                {deleting?<Spinner size={16} color="var(--red)"/>:'🗑 Delete'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Team detail */}
      {selectedTeam && (
        <TeamDetailModal
          team={selectedTeam}
          tasks={tasks}
          currentEmail={email}
          currentUserId={userId}
          onRemoveMember={handleRemoveMember}
          onClose={() => { setSelectedTeam(null); refresh() }}
          toast={toast}
        />
      )}
    </div>
  )
}

function TeamDetailModal({ team, tasks, currentEmail, currentUserId, onRemoveMember, onClose, toast }) {
  const [tab, setTab]                   = useState('members')
  const [members, setMembers]           = useState([])
  const [projects, setProjects]         = useState([])
  const [pendingInvites, setPendingInvites] = useState([])
  const [loadingM, setLoadingM]         = useState(false)
  const [loadingP, setLoadingP]         = useState(false)
  const [loadingI, setLoadingI]         = useState(false)
  const [inviteEmail, setInviteEmail]   = useState('')
  const [inviting, setInviting]         = useState(false)
  const [inviteResult, setInviteResult] = useState(null)
  const [newProject, setNewProject]     = useState({ name:'', description:'' })
  const [creatingP, setCreatingP]       = useState(false)

  const teamTasks = tasks.filter(t => t.team_id === team.id)
  const progress  = teamTasks.length ? Math.round(teamTasks.filter(t=>t.status==='done').length/teamTasks.length*100) : 0

  const myMembership = members.find(m => sameEmail(m.email, currentEmail))
  const isOwner = team.owner_id === currentUserId || myMembership?.role === 'owner'

  const loadMembers  = useCallback(async () => { setLoadingM(true); try { setMembers(await getTeamMembers(team.id) || []) } catch {} finally { setLoadingM(false) } }, [team.id])
  const loadProjects = useCallback(async () => { setLoadingP(true); try { setProjects(await getTeamProjects(team.id) || []) } catch {} finally { setLoadingP(false) } }, [team.id])
  const loadInvites  = useCallback(async () => { setLoadingI(true); try { setPendingInvites(await getTeamInvites(team.id) || []) } catch { setPendingInvites([]) } finally { setLoadingI(false) } }, [team.id])

  useEffect(() => { loadMembers(); loadProjects() }, [loadMembers, loadProjects])
  useEffect(() => { if (isOwner) loadInvites() }, [isOwner, loadInvites])

  const handleInvite = async (event) => {
    event?.preventDefault()
    if (!inviteEmail.trim()) { toast('Enter an email', 'warn'); return }
    setInviting(true); setInviteResult(null)
    try {
      const res = await inviteMember(team.id, inviteEmail)
      setInviteResult(res)
      toast(res.email_sent ? `✉ Email sent to ${inviteEmail}!` : `Invite link generated`)
      setInviteEmail(''); loadInvites()
    } catch (e) { toast(e.message, 'error') }
    finally { setInviting(false) }
  }

  const handleCancelInvite = async (inviteId) => {
    try { await cancelTeamInvite(team.id, inviteId); toast('Invitation cancelled'); loadInvites() }
    catch (e) { toast(e.message, 'error') }
  }

  const handleRemove = async (member) => {
    try {
      const removed = await onRemoveMember(team, member)
      if (removed) loadMembers()
    } catch (e) { toast(e.message, 'error') }
  }

  const handleCreateProject = async (event) => {
    event?.preventDefault()
    if (!newProject.name.trim()) { toast('Project name required', 'warn'); return }
    setCreatingP(true)
    try {
      await createTeamProject(team.id, { name: newProject.name.trim(), description: newProject.description })
      toast('Project created!'); setNewProject({ name:'', description:'' }); loadProjects()
    } catch (e) { toast(e.message, 'error') }
    finally { setCreatingP(false) }
  }

  const tabs = [
    ['members','👥 Members'],
    ['invites','✉ Invites'],
    ['projects','📁 Projects'],
    ['tasks','✓ Tasks'],
  ]

  return (
    <Modal open onClose={onClose} title={`◎  ${team.name}`} width={640}>
      {/* Stats */}
      <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap' }}>
        {[[teamTasks.length,'Tasks','var(--accent)'],[teamTasks.filter(t=>t.status==='done').length,'Done','var(--green)'],[members.length,'Members','var(--teal)'],[pendingInvites.length,'Pending','var(--text-2)']].map(([v,l,c])=>(
          <div key={l} style={{ flex:1, minWidth:70, padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, textAlign:'center', border:'1px solid var(--border)' }}>
            <div style={{ fontSize:20, fontWeight:800, color:c, fontFamily:"'Syne',sans-serif" }}>{v}</div>
            <div style={{ fontSize:11, color:'var(--text-2)', marginTop:2, fontWeight:500 }}>{l}</div>
          </div>
        ))}
      </div>
      <div className="progress-track" style={{ height:4, marginBottom:18 }}>
        <div className="progress-fill" style={{ width:`${progress}%` }} />
      </div>

      {/* Tabs — scrollable en móvil */}
      <div className="team-tabs" role="tablist" style={{ display:'flex', gap:4, marginBottom:16, background:'var(--bg-input)', borderRadius:10, padding:4 }}>
        {tabs.map(([id,label])=>(
          <button key={id} type="button" role="tab" aria-selected={tab===id}
            className={`tab ${tab===id?'active':''}`} onClick={()=>setTab(id)} style={{ flex:1 }}>{label}</button>
        ))}
      </div>

      {/* Members */}
      {tab==='members' && (
        <div>
          {loadingM ? <div>{[1,2].map(i=><div key={i} className="skeleton" style={{ height:54, borderRadius:10, marginBottom:8 }}/>)}</div>
          : members.length===0 ? <div style={{ textAlign:'center', padding:24, color:'var(--text-2)', fontSize:14 }}>No members yet.</div>
          : members.map(m=>{
            const isSelf = sameEmail(m.email, currentEmail)
            const canRemove = m.role !== 'owner' && (isOwner || isSelf)
            return (
              <div key={m.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, border:'1px solid var(--border)', marginBottom:8, background:'var(--bg-input)' }}>
                <Avatar name={m.username} size={36}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600 }}>{`${m.username}${isSelf ? ' (you)' : ''}`}</div>
                  <div style={{ fontSize:11, color:'var(--text-2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.email}</div>
                </div>
                <span style={{ fontSize:11, padding:'2px 8px', borderRadius:6, fontWeight:600, flexShrink:0,
                  background:m.role==='owner'?'rgba(124,109,250,.15)':'var(--bg-hover)',
                  color:m.role==='owner'?'var(--accent)':'var(--text-2)',
                  border:`1px solid ${m.role==='owner'?'rgba(124,109,250,.3)':'var(--border)'}` }}>
                  {m.role==='owner'?'👑 Owner':'Member'}
                </span>
                {canRemove && (
                  <button type="button" onClick={()=>handleRemove(m)} title={isSelf ? 'Leave team' : `Remove ${m.username}`}
                    aria-label={isSelf ? 'Leave team' : `Remove ${m.username}`}
                    style={{ background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', fontSize:15, padding:'2px 4px', transition:'color .15s', flexShrink:0 }}
                    onMouseEnter={e=>e.target.style.color='var(--red)'} onMouseLeave={e=>e.target.style.color='var(--text-3)'}>✕</button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Invites */}
      {tab==='invites' && (
        <div>
          {!isOwner && !loadingM ? (
            <div style={{ textAlign:'center', padding:24, color:'var(--text-2)', fontSize:14 }}>
              Only the team owner can invite or manage invitations.
            </div>
          ) : (
            <>
              <form onSubmit={handleInvite} style={{ marginBottom:16 }}>
                <label className="label" htmlFor="invite-email">Invite by email — anyone, registered or not</label>
                <div style={{ display:'flex', gap:8 }}>
                  <input id="invite-email" className="input" type="email" placeholder="anyone@example.com" value={inviteEmail}
                    onChange={e=>setInviteEmail(e.target.value)} style={{ flex:1 }} autoFocus/>
                  <button type="submit" className="btn-primary" disabled={inviting} style={{ padding:'10px 16px', flexShrink:0 }}>
                    {inviting?<Spinner size={15} color="#fff"/>:'✉ Send'}
                  </button>
                </div>
              </form>
              {inviteResult && (
                <div className="a-scale" style={{ padding:'12px 14px', borderRadius:12, marginBottom:14,
                  background:inviteResult.email_sent?'rgba(0,229,160,.07)':'rgba(255,181,71,.07)',
                  border:`1px solid ${inviteResult.email_sent?'rgba(0,229,160,.25)':'rgba(255,181,71,.25)'}` }}>
                  <div style={{ fontSize:13, fontWeight:600, marginBottom: inviteResult.email_sent ? 0 : 6, color:inviteResult.email_sent?'var(--green)':'var(--amber)' }}>
                    {inviteResult.email_sent ? '✉ Email sent!' : '⚠ Invitation created, but email could not be sent'}
                  </div>
                  {!inviteResult.email_sent && (
                    <div style={{ fontSize:12, color:'var(--text-2)', lineHeight:1.5 }}>
                      El enlace de invitación se envía por email por seguridad y no se muestra en pantalla. Verificá la configuración de Brevo y reintentá la invitación.
                    </div>
                  )}
                  <button type="button" onClick={()=>setInviteResult(null)} style={{ background:'none', border:'none', color:'var(--text-2)', cursor:'pointer', fontSize:12, marginTop:8, fontFamily:"'Inter',sans-serif" }}>Dismiss ✕</button>
                </div>
              )}
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:8 }}>Pending ({pendingInvites.length})</div>
              {loadingI ? <div className="skeleton" style={{ height:50, borderRadius:10 }}/> : pendingInvites.length===0
                ? <div style={{ textAlign:'center', padding:20, color:'var(--text-3)', fontSize:13, border:'1px dashed var(--border)', borderRadius:10 }}>No pending invitations</div>
                : pendingInvites.map(inv=>(
                  <div key={inv.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, border:'1px solid var(--border)', marginBottom:8, background:'var(--bg-input)' }}>
                    <div aria-hidden="true" style={{ fontSize:20, flexShrink:0 }}>✉</div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{inv.email}</div>
                      <div style={{ fontSize:11, color:'var(--text-2)' }}>{inv.created_at ? new Date(inv.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'}) : ''}</div>
                    </div>
                    <span style={{ fontSize:11, padding:'2px 8px', borderRadius:6, background:'rgba(255,181,71,.12)', color:'var(--amber)', border:'1px solid rgba(255,181,71,.25)', fontWeight:600, flexShrink:0 }}>Pending</span>
                    <button type="button" onClick={()=>handleCancelInvite(inv.id)} aria-label={`Cancel invitation for ${inv.email}`}
                      style={{ background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', fontSize:15, padding:'2px 4px', transition:'color .15s', flexShrink:0 }}
                      onMouseEnter={e=>e.target.style.color='var(--red)'} onMouseLeave={e=>e.target.style.color='var(--text-3)'}>✕</button>
                  </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Projects */}
      {tab==='projects' && (
        <div>
          {isOwner ? (
            <form onSubmit={handleCreateProject} style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
              <input className="input" aria-label="Project name" placeholder="Project name" value={newProject.name} onChange={e=>setNewProject(f=>({...f,name:e.target.value}))} style={{ flex:1, minWidth:130 }} required/>
              <input className="input" aria-label="Project description" placeholder="Description (optional)" value={newProject.description} onChange={e=>setNewProject(f=>({...f,description:e.target.value}))} style={{ flex:1, minWidth:130 }}/>
              <button type="submit" className="btn-teal" disabled={creatingP} style={{ padding:'10px 16px', flexShrink:0 }}>
                {creatingP?<Spinner size={14}/>:'+ Add'}
              </button>
            </form>
          ) : (
            <div style={{ marginBottom:14, fontSize:13, color:'var(--text-2)' }}>Solo el propietario del equipo puede crear proyectos.</div>
          )}
          {loadingP ? <div className="skeleton" style={{ height:54, borderRadius:10 }}/> : projects.length===0
            ? <div style={{ textAlign:'center', padding:24, color:'var(--text-2)', fontSize:14 }}>No projects yet.</div>
            : projects.map(p=>(
              <div key={p.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:10, border:'1px solid var(--border)', marginBottom:8, background:'var(--bg-input)' }}>
                <div aria-hidden="true" style={{ width:34, height:34, borderRadius:9, background:'linear-gradient(135deg,var(--accent),var(--teal))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>📁</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600 }}>{p.name}</div>
                  {p.description&&<div style={{ fontSize:11, color:'var(--text-2)' }}>{p.description}</div>}
                </div>
              </div>
          ))}
        </div>
      )}

      {/* Tasks */}
      {tab==='tasks' && (
        <div>
          {teamTasks.length===0 ? <div style={{ textAlign:'center', padding:24, color:'var(--text-2)', fontSize:14 }}>No tasks yet.</div>
          : teamTasks.map(t=>{
            const pri=PRIORITY_CONFIG[t.priority]||PRIORITY_CONFIG.medium
            const sta=STATUS_CONFIG[t.status]||STATUS_CONFIG.todo
            return (
              <div key={t.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, border:'1px solid var(--border)', marginBottom:8, background:'var(--bg-input)' }}>
                <div aria-hidden="true" style={{ width:7, height:7, borderRadius:'50%', background:sta.dot, flexShrink:0 }}/>
                <div style={{ flex:1, fontSize:13, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.title}</div>
                <span className="badge" style={{ background:`${pri.color}14`, color:pri.color, fontSize:11, flexShrink:0 }}>{pri.icon}</span>
                <span className="badge" style={{ background:`${sta.dot}18`, color:sta.dot, fontSize:11, flexShrink:0 }}>{sta.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
