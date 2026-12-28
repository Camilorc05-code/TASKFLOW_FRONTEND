import { useState, useEffect, useCallback, useRef } from 'react'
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
import Icon    from '../components/ui/Icon'
import {
  createTeam, deleteTeam,
  getTeamMembers, removeMember,
  getTeamInvites, cancelTeamInvite, inviteMember,
  getTeamProjects, createTeamProject,
} from '../services/api'

const EMAIL_ERROR_HINTS = {
  not_configured: 'Brevo no está configurado en el backend (faltan BREVO_API_KEY o BREVO_SENDER_EMAIL).',
  rejected: 'Brevo rechazó el envío. Revisá la clave API, el remitente verificado y los límites de la cuenta.',
  network_error: 'No se pudo conectar con Brevo (error de red o timeout).',
}

const inviteErrorHint = (code) =>
  EMAIL_ERROR_HINTS[code] || 'Verificá la configuración de Brevo y reintentá la invitación.'

const inviteCreatedLabel = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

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
      toast('Team created!')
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
          <div className="eyebrow a-fadein" style={{ marginBottom:7, display:'flex', alignItems:'center', gap:7 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Collaboration
          </div>
          <h1 className="a-slidel page-title">Teams</h1>
          <p className="page-subtitle">{`${teams.length} team${teams.length!==1?'s':''}`}</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setShowCreate(true)} style={{ flexShrink:0 }}>
          <Icon name="plus" size={15} /> New Team
        </button>
      </div>

      {loading ? (
        <div className="team-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:160, borderRadius:16 }} />)}
        </div>
      ) : error ? (
        <div className="empty-state a-scale" style={{ maxWidth:440, margin:'0 auto' }}>
          <div className="empty-icon" style={{ color:'var(--red)', background:'var(--red-soft)', borderColor:'var(--red-border)' }}>
            <Icon name="alert" size={26} />
          </div>
          <h3 className="empty-title">Could not load teams</h3>
          <p className="empty-desc">{`Could not load teams: ${error}`}</p>
          <button type="button" className="btn-primary" onClick={refresh}>
            <Icon name="refresh" size={14} /> Retry
          </button>
        </div>
      ) : teams.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Icon name="users" size={26} /></div>
          <h3 className="empty-title">No teams yet</h3>
          <p className="empty-desc">Create a team and invite collaborators.</p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            <Icon name="plus" size={14} /> Create First Team
          </button>
        </div>
      ) : (
        <div className="team-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {teams.map((team, i) => {
            const tt       = tasks.filter(t => t.team_id === team.id)
            const done     = tt.filter(t => t.status === 'done').length
            const progress = tt.length ? Math.round(done/tt.length*100) : 0
            return (
              <div key={team.id} className="panel team-card a-fadeup" style={{ animationDelay:`${.04*i}s` }}>
                {team.owner_id === userId && (
                <button type="button" onClick={e=>{e.stopPropagation();setDeleteConfirm(team)}} title="Delete team" aria-label={`Delete team ${team.name}`}
                  className="icon-btn"
                  style={{ position:'absolute', top:14, right:12, zIndex:1 }}
                  onMouseEnter={e=>{e.currentTarget.style.color='var(--red)';e.currentTarget.style.background='var(--red-soft)'}}
                  onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
                  <Icon name="trash" size={15} />
                </button>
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
                  <div style={{ display:'flex', alignItems:'flex-start', gap:13, padding:'16px 16px 14px', paddingRight:42 }}>
                    <div className="feature-icon" style={{ width:42, height:42, marginBottom:0 }}>
                      <Icon name="users" size={19} />
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <h3 translate="no" style={{ fontSize:15, fontWeight:600, marginBottom:3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.name}</h3>
                      {team.description && <p translate="no" style={{ fontSize:12, color:'var(--text-2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{team.description}</p>}
                      {!team.description && <div className="eyebrow" style={{ fontSize:10 }}>Team workspace</div>}
                    </div>
                  </div>
                  <div style={{ padding:'12px 16px 15px', borderTop:'1px solid var(--border-subtle)', background:'var(--surface-input)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:12, color:'var(--text-2)', marginBottom:9 }}>
                      <span>{`${tt.length} tasks · ${done} done`}</span>
                      <strong style={{ color:'var(--text)', fontWeight:600 }}>{`${progress}%`}</strong>
                    </div>
                    <div className="progress-track" style={{ height:5, marginBottom:11 }}>
                      <div className="progress-fill" style={{ width:`${progress}%` }} />
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontSize:11.5, color:'var(--text-3)' }}>{`${progress}% complete`}</span>
                      <span style={{ fontSize:12, color:'var(--accent)', fontWeight:600, display:'inline-flex',alignItems:'center',gap:4 }}>
                        View <Icon name="arrowR" size={13} />
                      </span>
                    </div>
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
            <div style={{ padding:'14px 16px', background:'var(--red-soft)', border:'1px solid var(--red-border)', borderRadius:12, marginBottom:18 }}>
              <p style={{ fontSize:13.5, lineHeight:1.6, color:'var(--text-2)' }}>
                Delete <strong style={{ color:'var(--text)' }}>"{deleteConfirm.name}"</strong>? This removes all members and invitations.
                Its tasks are kept, but will no longer belong to a team.
                <strong style={{ color:'var(--red)', display:'block', marginTop:6 }}>This cannot be undone.</strong>
              </p>
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button className="btn-ghost" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)} disabled={deleting}>
                {deleting?<Spinner size={15} color="var(--red)"/>:<><Icon name="trash" size={14} /> Delete</>}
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
  const invitingRef                     = useRef(false)
  const [inviteResult, setInviteResult] = useState(null)
  const [inviteListError, setInviteListError] = useState(null)
  const [newProject, setNewProject]     = useState({ name:'', description:'' })
  const [creatingP, setCreatingP]       = useState(false)

  const teamTasks = tasks.filter(t => t.team_id === team.id)
  const progress  = teamTasks.length ? Math.round(teamTasks.filter(t=>t.status==='done').length/teamTasks.length*100) : 0

  const myMembership = members.find(m => sameEmail(m.email, currentEmail))
  const isOwner = team.owner_id === currentUserId || myMembership?.role === 'owner'

  const safeErrorText = (e) => {
    const msg = typeof e?.message === 'string' ? e.message.trim() : ''
    return msg || 'Could not complete the request. Please try again.'
  }

  const loadMembers  = useCallback(async () => { setLoadingM(true); try { setMembers(await getTeamMembers(team.id) || []) } catch {} finally { setLoadingM(false) } }, [team.id])
  const loadProjects = useCallback(async () => { setLoadingP(true); try { setProjects(await getTeamProjects(team.id) || []) } catch {} finally { setLoadingP(false) } }, [team.id])
  const loadInvites  = useCallback(async () => {
    setLoadingI(true)
    try {
      const data = await getTeamInvites(team.id)
      setPendingInvites(Array.isArray(data) ? data : [])
      setInviteListError(null)
    } catch (e) {
      // Un fallo transitorio no debe borrar las invitaciones ya visibles.
      setInviteListError(safeErrorText(e))
    } finally { setLoadingI(false) }
  }, [team.id])

  useEffect(() => { loadMembers(); loadProjects() }, [loadMembers, loadProjects])
  useEffect(() => { if (isOwner) loadInvites() }, [isOwner, loadInvites])

  const handleInvite = async (event) => {
    event?.preventDefault()
    if (invitingRef.current) return
    const email = String(inviteEmail || '').trim()
    if (!email) { toast('Enter an email', 'warn'); return }

    // El ref bloquea dobles envíos incluso antes de que React re-renderice.
    invitingRef.current = true
    setInviting(true)
    setInviteResult(null)
    try {
      const res = await inviteMember(team.id, email)
      const payload = res && typeof res === 'object' ? res : {}
      const emailSent = payload.email_sent === true
      setInviteResult({
        status: emailSent ? 'sent' : 'created_email_failed',
        email,
        reason: emailSent ? null : (typeof payload.email_error === 'string' ? payload.email_error : null),
      })
      if (emailSent) {
        toast(`Email sent to ${email}!`)
        setInviteEmail('')
      } else {
        // La invitación existe, pero nadie recibió el correo: conservamos el
        // email en el campo para reintentar sin dar a entender que se envió.
        toast('Invitation created, but email could not be sent', 'warn')
      }
      loadInvites()
    } catch (e) {
      const text = safeErrorText(e)
      setInviteResult({ status: 'error', email, message: text })
      toast(text, 'error')
    } finally {
      invitingRef.current = false
      setInviting(false)
    }
  }

  const handleCancelInvite = async (inviteId) => {
    try { await cancelTeamInvite(team.id, inviteId); toast('Invitation cancelled'); loadInvites() }
    catch (e) { setInviteListError(safeErrorText(e)); toast(safeErrorText(e), 'error') }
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
    ['members','users','Members'],
    ['invites','mail','Invites'],
    ['projects','folder','Projects'],
    ['tasks','tasks','Tasks'],
  ]

  return (
    <Modal open onClose={onClose} title={team.name} titleLiteral width={640}>
      {/* Stats */}
      <div style={{ display:'flex', gap:10, marginBottom:16, flexWrap:'wrap' }}>
        {[[teamTasks.length,'Tasks','var(--accent)'],[teamTasks.filter(t=>t.status==='done').length,'Done','var(--green)'],[members.length,'Members','var(--violet)'],[pendingInvites.length,'Pending','var(--amber)']].map(([v,l,c])=>(
          <div key={l} className="stat-tile" style={{ flex:1, minWidth:70, padding:'10px 12px', borderTop:`2px solid ${c}` }}>
            <div className="stat-tile-value" style={{ fontSize:20, color:c }}>{v}</div>
            <div className="stat-tile-label">{l}</div>
          </div>
        ))}
      </div>
      <div className="progress-track" style={{ height:4, marginBottom:18 }}>
        <div className="progress-fill" style={{ width:`${progress}%` }} />
      </div>

      {/* Tabs — scrollable en móvil */}
      <div className="team-tabs" role="tablist" style={{ display:'flex', gap:4, marginBottom:16, background:'var(--surface-input)', borderRadius:10, padding:4 }}>
        {tabs.map(([id,icon,label])=>(
          <button key={id} type="button" role="tab" aria-selected={tab===id}
            className={`tab ${tab===id?'active':''}`} onClick={()=>setTab(id)} style={{ flex:1 }}>
            <Icon name={icon} size={14} /> {label}
          </button>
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
              <div key={m.id} className="detail-row" style={{ marginBottom:8 }}>
                <Avatar name={m.username} size={34}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div translate="no" style={{ fontSize:13, fontWeight:600 }}>{`${m.username}${isSelf ? ' (you)' : ''}`}</div>
                  <div translate="no" style={{ fontSize:11, color:'var(--text-2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.email}</div>
                </div>
                <span className="badge" style={{
                  fontWeight:600, flexShrink:0,
                  background:m.role==='owner'?'var(--violet-soft)':'var(--surface-elev)',
                  color:m.role==='owner'?'var(--violet)':'var(--text-2)',
                  border:`1px solid ${m.role==='owner'?'rgba(156,134,245,.28)':'var(--border)'}`,
                }}>
                  {m.role==='owner' && <Icon name="crown" size={11} />}
                  {m.role==='owner'?'Owner':'Member'}
                </span>
                {canRemove && (
                  <button type="button" onClick={()=>handleRemove(m)} title={isSelf ? 'Leave team' : `Remove ${m.username}`}
                    aria-label={isSelf ? 'Leave team' : `Remove ${m.username}`}
                    className="icon-btn"
                    onMouseEnter={e=>e.target.style.color='var(--red)'} onMouseLeave={e=>e.target.style.color='var(--text-3)'}>
                    <Icon name="close" size={14} />
                  </button>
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
              <form onSubmit={handleInvite} aria-busy={inviting} style={{ marginBottom:16 }}>
                <label className="label" htmlFor="invite-email">Invite by email — anyone, registered or not</label>
                <div style={{ display:'flex', gap:8 }}>
                  <input id="invite-email" className="input" type="email" placeholder="anyone@example.com" value={inviteEmail}
                    onChange={e=>setInviteEmail(e.target.value)} disabled={inviting} style={{ flex:1 }} autoFocus/>
                  <button type="submit" className="btn-primary" disabled={inviting} style={{ flexShrink:0 }}>
                    {inviting?<Spinner size={15} color="#fff"/>:<><Icon name="send" size={14} /> Send</>}
                  </button>
                </div>
              </form>
              {inviteResult && (
                <div className="a-scale" role="status" aria-live="polite" style={{ padding:'12px 14px', borderRadius:10, marginBottom:14,
                  background:inviteResult.status==='sent'?'var(--green-soft)':inviteResult.status==='error'?'var(--red-soft)':'var(--amber-soft)',
                  border:`1px solid ${inviteResult.status==='sent'?'var(--green-border)':inviteResult.status==='error'?'var(--red-border)':'var(--amber-border)'}`,
                  borderLeft:`3px solid ${inviteResult.status==='sent'?'var(--green)':inviteResult.status==='error'?'var(--red)':'var(--amber)'}` }}>
                  <div style={{ fontSize:13, fontWeight:600, marginBottom: inviteResult.status==='sent' ? 0 : 6,
                    color:inviteResult.status==='sent'?'var(--green)':inviteResult.status==='error'?'var(--red)':'var(--amber)',
                    display:'flex',alignItems:'center',gap:7 }}>
                    <Icon name={inviteResult.status==='sent'?'checkCircle':'alert'} size={14} />
                    {inviteResult.status==='sent' ? 'Email sent!'
                      : inviteResult.status==='error' ? 'Could not send the invitation'
                      : 'Invitation created, but email could not be sent'}
                  </div>
                  {inviteResult.status!=='sent' && (
                    <div style={{ fontSize:12, color:'var(--text-2)', lineHeight:1.5 }}>
                      {inviteResult.status==='error'
                        ? (inviteResult.message || 'Please try again.')
                        : <>
                            El enlace de invitación se envía por email por seguridad y no se muestra en pantalla.{' '}
                            {inviteErrorHint(inviteResult.reason)} Podés reintentar con el mismo correo.
                          </>}
                    </div>
                  )}
                  <button type="button" onClick={()=>setInviteResult(null)} style={{ background:'none', border:'none', color:'var(--text-2)', cursor:'pointer', fontSize:12, marginTop:8 }}>Dismiss</button>
                </div>
              )}
              <div className="section-label" style={{ marginBottom:8 }}>{`Pending (${pendingInvites.length})`}</div>
              {inviteListError && (
                <div role="alert" className="alert-box" style={{ marginBottom:10 }}>
                  <Icon name="alert" size={15} />
                  <span style={{ flex:1 }}>{`Could not refresh invitations: ${inviteListError}`}</span>
                  <button type="button" className="btn-ghost" onClick={loadInvites} style={{ fontSize:12 }}>Retry</button>
                </div>
              )}
              {loadingI ? <div className="skeleton" style={{ height:50, borderRadius:10 }}/> : pendingInvites.length===0
                ? <div style={{ textAlign:'center', padding:20, color:'var(--text-3)', fontSize:13, border:'1px dashed var(--border)', borderRadius:10 }}>No pending invitations</div>
                : pendingInvites.map(inv=>(
                  <div key={inv.id ?? inv.email} className="detail-row" style={{ marginBottom:8 }}>
                    <Icon name="mail" size={17} style={{ color:'var(--text-3)' }} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div translate="no" style={{ fontSize:13, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{inv.email}</div>
                      <div style={{ fontSize:11, color:'var(--text-2)' }}>{inviteCreatedLabel(inv.created_at)}</div>
                    </div>
                    <span className="badge" style={{ background:'var(--amber-soft)', color:'var(--amber)', border:'var(--amber-border)', fontWeight:600, flexShrink:0 }}>Pending</span>
                    <button type="button" onClick={()=>handleCancelInvite(inv.id)} aria-label={`Cancel invitation for ${inv.email}`}
                      className="icon-btn"
                      onMouseEnter={e=>e.target.style.color='var(--red)'} onMouseLeave={e=>e.target.style.color='var(--text-3)'}>
                      <Icon name="close" size={14} />
                    </button>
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
              <button type="submit" className="btn-teal" disabled={creatingP} style={{ flexShrink:0 }}>
                {creatingP?<Spinner size={14}/>:<><Icon name="plus" size={14} /> Add</>}
              </button>
            </form>
          ) : (
            <div style={{ marginBottom:14, fontSize:13, color:'var(--text-2)' }}>Solo el propietario del equipo puede crear proyectos.</div>
          )}
          {loadingP ? <div className="skeleton" style={{ height:54, borderRadius:10 }}/> : projects.length===0
            ? <div style={{ textAlign:'center', padding:24, color:'var(--text-2)', fontSize:14 }}>No projects yet.</div>
            : projects.map(p=>(
              <div key={p.id} className="detail-row" style={{ marginBottom:8 }}>
                <div aria-hidden="true" style={{ width:34, height:34, borderRadius:9, background:'var(--surface-elev)', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--accent)', flexShrink:0 }}>
                  <Icon name="folder" size={16} />
                </div>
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
              <div key={t.id} className="detail-row" style={{ marginBottom:8 }}>
                <span className="badge-dot" style={{ background:sta.dot }} />
                <div style={{ flex:1, fontSize:13, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.title}</div>
                <span className="badge" style={{ background:pri.badge, color:pri.color, border:`1px solid ${pri.border}`, flexShrink:0 }}><Icon name={pri.icon} size={11} /> {pri.label}</span>
                <span className="badge" style={{ background:sta.badge, color:sta.text, border:`1px solid ${sta.border}`, flexShrink:0 }}>{sta.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
