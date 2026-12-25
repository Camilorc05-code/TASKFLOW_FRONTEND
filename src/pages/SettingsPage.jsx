import { useEffect, useState } from 'react'
import { changePassword, updateProfile } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/ui/Spinner'
import Avatar from '../components/ui/Avatar'
import Icon from '../components/ui/Icon'

export default function SettingsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [tab, setTab] = useState('profile')

  return (
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding:'24px 28px' }}>
      <div style={{ marginBottom:22 }}>
        <div className="eyebrow a-fadein" style={{ marginBottom:7, display:'flex', alignItems:'center', gap:7 }}>
          <span className="badge-dot" style={{ background:'var(--accent)' }} /> Account settings
        </div>
        <h1 className="a-slidel page-title">Settings</h1>
        <p className="page-subtitle">Manage your account</p>
      </div>

      {/* En móvil: tabs horizontales. En desktop: side nav */}
      <div className="settings-grid" style={{ display:'grid', gridTemplateColumns:'180px 1fr', gap:22, alignItems:'start' }}>

        {/* Side nav / tabs */}
        <div className="settings-sidenav card a-fadein" role="tablist" aria-label="Settings sections" style={{ padding:8 }}>
          <div className="nav-group-label" style={{ marginBottom:6 }}>Preferences</div>
          {[['profile','user','Profile'],['security','lock','Security']].map(([id,icon,label])=>(
            <button key={id} type="button" role="tab" aria-selected={tab===id} onClick={()=>setTab(id)}
              className={`nav-link ${tab===id?'active':''}`}>
              <Icon name={icon} size={16} /> {label}
            </button>
          ))}
        </div>

        <div className="a-slider" style={{ animationDelay:'.06s' }}>
          {tab==='profile'  && <ProfilePanel toast={toast} />}
          {tab==='security' && <SecurityPanel toast={toast} />}
        </div>
      </div>
    </div>
  )
}

function ProfilePanel({ toast }) {
  const { user, email, updateUser } = useAuth()
  const [form, setForm] = useState({ username: user || '', email: email || '' })
  const [loading, setLoading] = useState(false)

  // La sesión se completa desde el backend; sincronizamos si llega después.
  useEffect(() => {
    setForm(f => ({ username: user || f.username, email: email || f.email }))
  }, [user, email])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const emailChanged = (email || '').trim().toLowerCase() !== form.email.trim().toLowerCase()

  const handleSave = async (event) => {
    event?.preventDefault()
    if (!form.username.trim()) {
      toast('Username cannot be empty', 'warn')
      return
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast('Enter a valid email address', 'warn')
      return
    }

    try {
      setLoading(true)
      const response = await updateProfile({
        username: form.username.trim(),
        email: form.email.trim(),
      })
      updateUser(response.user.username, response.user.email, response.access_token, response.user.id)
      setForm({ username: response.user.username, email: response.user.email })
      toast(emailChanged ? 'Profile updated. Your email was changed.' : 'Profile updated successfully')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="panel" onSubmit={handleSave}>
      <div className="panel-header">
        <div>
          <div className="panel-title"><Icon name="user" size={16} style={{ color:'var(--accent)' }} /> Profile</div>
          <div className="panel-sub">Update how you appear in your workspace</div>
        </div>
      </div>
      <div className="panel-body">

      <div className="sidebar-user" style={{
        display:'flex', alignItems:'center', gap:14, padding:'14px 16px', marginBottom:20,
      }}>
        <Avatar name={form.username || user} size={48} style={{ boxShadow:'0 0 0 2px var(--surface), 0 0 0 3px var(--border-2)' }} />
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:15,fontWeight:600,marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>
            {form.username || 'Member'}
          </div>
          <div style={{ fontSize:12,color:'var(--text-2)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>
            {form.email || 'Member · TaskFlow'}
          </div>
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <div>
          <label className="label" htmlFor="settings-username">Username</label>
          <input id="settings-username" className="input" autoComplete="username"
            value={form.username} onChange={(e) => set('username', e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="settings-email">Email</label>
          <input id="settings-email" className="input" type="email" autoComplete="email"
            value={form.email} onChange={(e) => set('email', e.target.value)} required />
          {emailChanged && (
            <p style={{ fontSize:12, color:'var(--text-2)', marginTop:6 }}>
              Changing your email updates your login. Your current session stays active.
            </p>
          )}
        </div>
      </div>

      <div style={{ display:'flex', justifyContent:'flex-end', marginTop:18 }}>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Spinner size={15} color="#fff" /> : <><Icon name="save" size={14} /> Save Changes</>}
        </button>
      </div>
      </div>
    </form>
  )
}

function SecurityPanel({ toast }) {
  const { user, email, updateUser } = useAuth()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ current_password:'', new_password:'', confirm:'' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const match    = form.new_password && form.confirm && form.new_password === form.confirm
  const mismatch = form.confirm && form.new_password !== form.confirm

  const handleSubmit = async (event) => {
    event?.preventDefault()
    if (!form.current_password || !form.new_password || !form.confirm) { toast('Fill all fields', 'warn'); return }
    if (!match) { toast('Passwords do not match', 'warn'); return }
    if (form.new_password.length < 6) { toast('Min 6 characters', 'warn'); return }
    setLoading(true)
    try {
      const data = await changePassword({ current_password:form.current_password, new_password:form.new_password })
      // El backend rota el JWT al cambiar la clave; conservamos la sesión.
      if (data?.access_token) updateUser(user, email, data.access_token)
      toast('Password changed!')
      setForm({ current_password:'', new_password:'', confirm:'' })
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="panel-header">
        <div>
          <div className="panel-title"><Icon name="lock" size={16} style={{ color:'var(--accent)' }} /> Change Password</div>
          <div className="panel-sub">At least 6 characters.</div>
        </div>
      </div>
      <div className="panel-body">
      <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
        <div><label className="label" htmlFor="current-password">Current Password</label>
          <input id="current-password" className="input" type="password" autoComplete="current-password"
            placeholder="Your current password" value={form.current_password}
            onChange={e=>set('current_password',e.target.value)} required /></div>
        <div style={{ borderTop:'1px solid var(--border)', paddingTop:14 }}>
          <label className="label" htmlFor="new-password">New Password</label>
          <input id="new-password" className="input" type="password" autoComplete="new-password"
            placeholder="At least 6 characters" value={form.new_password}
            onChange={e=>set('new_password',e.target.value)} required /></div>
        <div>
          <label className="label" htmlFor="confirm-password">Confirm New Password</label>
          <input id="confirm-password" className="input" type="password" autoComplete="new-password"
            placeholder="Repeat new password" value={form.confirm}
            onChange={e=>set('confirm',e.target.value)} required
            aria-invalid={!!mismatch}
            style={{ borderColor:mismatch?'var(--red)':match?'var(--green)':'' }}/>
          {mismatch && <p role="alert" style={{ fontSize:12, color:'var(--red)', marginTop:6, display:'flex',alignItems:'center',gap:5 }}><Icon name="alert" size={12} /> Do not match</p>}
          {match    && <p style={{ fontSize:12, color:'var(--green)', marginTop:6, display:'flex',alignItems:'center',gap:5 }}><Icon name="check" size={12} /> Match</p>}
        </div>
        {form.new_password && (
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {[['6+ chars', form.new_password.length>=6],['Uppercase',/[A-Z]/.test(form.new_password)],['Number',/\d/.test(form.new_password)]].map(([h,ok])=>(
              <span key={h} className="badge" style={{
                background:ok?'var(--green-soft)':'var(--surface-input)',
                color:ok?'var(--green)':'var(--text-3)',
                border:`1px solid ${ok?'var(--green-border)':'var(--border)'}`,
              }}>
                {ok ? <Icon name="check" size={11} /> : <span className="badge-dot" style={{ background:'var(--border-2)' }} />} {h}
              </span>
            ))}
          </div>
        )}
        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={()=>setForm({current_password:'',new_password:'',confirm:''})}>Clear</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading?<Spinner size={15} color="#fff"/>:<><Icon name="lock" size={14} /> Update Password</>}
          </button>
        </div>
      </div>
      </div>
    </form>
  )
}
