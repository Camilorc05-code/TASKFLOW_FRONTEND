import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from '../components/ui/Spinner'
import Icon from '../components/ui/Icon'
import {
  login,
  acceptInvite,
  getInvitePreview,
  acceptInviteRegistration,
} from '../services/api'
import { storage } from '../services/storage'

export default function AcceptInvitePage() {
  const [params]        = useSearchParams()
  const token           = params.get('token')
  const navigate        = useNavigate()
  const { isAuthenticated, checking, email: currentEmail, logIn, logOut } = useAuth()

  const [preview, setPreview]     = useState(null)
  const [status, setStatus]       = useState('loading') // loading | ready | accepting | register | login | mismatch | success | error
  const [message, setMessage]     = useState('')
  const [busy, setBusy]           = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [regForm, setRegForm]     = useState({ username: '', password: '', confirmPassword: '' })
  const [loginPassword, setLoginPassword] = useState('')
  const autoAcceptedRef           = useRef(null)

  const finishSuccess = (text) => {
    storage.remove('taskflow_pending_invite')
    setMessage(text)
    setStatus('success')
  }

  const handlePreviewError = (e) => {
    setStatus('error')
    setMessage(e?.message || 'This invitation is invalid or has expired.')
  }

  // 1) El backend valida el token antes de mostrar cualquier formulario.
  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Invalid invite link — no token found.')
      return
    }
    let cancelled = false
    setStatus('loading')
    getInvitePreview(token)
      .then(data => {
        if (cancelled) return
        setPreview(data)
        setStatus('ready')
      })
      .catch(e => { if (!cancelled) handlePreviewError(e) })
    return () => { cancelled = true }
  }, [token])

  // 2) Elegir flujo: registro (sin cuenta) vs login/aceptación (con cuenta).
  useEffect(() => {
    if (checking || status !== 'ready' || !preview) return

    if (preview.status === 'needs_registration') {
      setStatus('register')
      return
    }

    if (!isAuthenticated) {
      setStatus('login')
      return
    }

    const sameEmail = (currentEmail || '').trim().toLowerCase() === (preview.email || '').trim().toLowerCase()
    if (!sameEmail) {
      setStatus('mismatch')
      return
    }

    if (autoAcceptedRef.current === token) return
    autoAcceptedRef.current = token
    setStatus('accepting')
    autoAcceptedRef.current = token
    acceptInvite(token)
      .then(() => finishSuccess(`You have joined ${preview.team_name || 'the team'}!`))
      .catch(e => {
        if (e?.status === 400 && /already a member/i.test(e?.message || '')) {
          finishSuccess('You are already a member of this team.')
        } else {
          handlePreviewError(e)
        }
      })
  }, [checking, status, preview, isAuthenticated, currentEmail, token])

  const handleRegister = async (event) => {
    event.preventDefault()
    if (busy) return
    if (regForm.username.trim().length < 3) { setMessage('Username must be at least 3 characters'); return }
    if (regForm.password.length < 6) { setMessage('Password must be at least 6 characters'); return }
    if (regForm.password !== regForm.confirmPassword) { setMessage('Passwords do not match'); return }

    setBusy(true)
    setMessage('')
    try {
      const data = await acceptInviteRegistration({
        token,
        username: regForm.username.trim(),
        password: regForm.password,
      })
      logIn(data.user.username, data.access_token, data.user.email, data.user.id)
      finishSuccess(data.message || `You have joined ${preview?.team_name || 'the team'}!`)
    } catch (e) {
      if (e?.status === 409 && /account already exists/i.test(e?.message || '')) {
        setPreview(p => ({ ...p, status: 'needs_login' }))
        setStatus(isAuthenticated ? 'mismatch' : 'login')
        setMessage(e.message)
      } else {
        setMessage(e?.message || 'Could not create your account. Please try again.')
      }
    } finally { setBusy(false) }
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      const data = await login(preview.email, loginPassword)
      logIn(data.user.username, data.access_token, data.user.email, data.user.id)
      const sameEmail = (data.user.email || '').trim().toLowerCase() === (preview.email || '').trim().toLowerCase()
      if (!sameEmail) {
        setStatus('mismatch')
        setMessage(`You signed in as ${data.user.email}, but this invitation was sent to ${preview.email}. Sign out and sign in with the invited address.`)
        return
      }
      // El efecto automático no debe repetir la aceptación.
      autoAcceptedRef.current = token
      await acceptInvite(token)
      finishSuccess(`You have joined ${preview.team_name || 'the team'}!`)
    } catch (e) {
      if (e?.status === 400 && /already a member/i.test(e?.message || '')) {
        finishSuccess('You are already a member of this team.')
      } else {
        setMessage(e?.message || 'Could not sign in or accept the invitation.')
      }
    } finally { setBusy(false) }
  }

  const handleSignOut = () => {
    logOut()
    setStatus('login')
    setMessage('')
  }

  const teamLabel = preview?.team_name || 'your team'
  const invitedEmail = preview?.email || ''

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:24 }}>
      <div className="card a-scale" style={{ padding:'36px 32px', maxWidth:460, width:'100%', textAlign:'center', boxShadow:'var(--shadow-lg)' }}>

        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginBottom:24 }}>
          <div aria-hidden="true" className="brand-mark" style={{
            width:36,height:36,borderRadius:10,
            display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',
          }}>
            <Icon name="bolt" size={18} strokeWidth={2} />
          </div>
          <span style={{ fontSize:18,fontWeight:650,letterSpacing:'-.02em' }}>TaskFlow</span>
        </div>

        {(status === 'loading' || status === 'accepting') && (
          <>
            <div style={{ marginBottom:18 }}><Spinner size={36} /></div>
            <h2 style={{ fontSize:18,fontWeight:600,marginBottom:6 }}>
              {status === 'accepting' ? 'Adding you to the team...' : 'Validating invitation...'}
            </h2>
            <p style={{ color:'var(--text-2)', fontSize:13 }}>Just a moment</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="empty-icon" style={{ background:'var(--green-soft)',borderColor:'var(--green-border)',color:'var(--green)' }}>
              <Icon name="checkCircle" size={26} />
            </div>
            <h2 style={{ fontSize:20,fontWeight:600,marginBottom:10,color:'var(--green)' }}>You're in!</h2>
            <p style={{ color:'var(--text-2)', fontSize:13.5, marginBottom:22, lineHeight:1.6 }}>{message}</p>
            <button className="btn-primary" onClick={() => navigate('/teams')} style={{ width:'100%', justifyContent:'center' }}>
              Go to Teams <Icon name="arrowR" size={14} />
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="empty-icon" style={{ color:'var(--red)', background:'var(--red-soft)',borderColor:'var(--red-border)' }}>
              <Icon name="alert" size={24} />
            </div>
            <h2 style={{ fontSize:19,fontWeight:600,marginBottom:10,color:'var(--red)' }}>Invite Failed</h2>
            <p style={{ color:'var(--text-2)', fontSize:13.5, marginBottom:24, lineHeight:1.6 }}>{message}</p>
            <button className="btn-ghost" onClick={() => navigate('/')} style={{ width:'100%', justifyContent:'center' }}>
              <Icon name="arrowL" size={14} /> Back to Home
            </button>
          </>
        )}

        {status === 'register' && (
          <>
            <div className="empty-icon" style={{ color:'var(--accent)', background:'var(--accent-soft)',borderColor:'var(--accent-border)' }}>
              <Icon name="users" size={24} />
            </div>
            <h2 style={{ fontSize:19,fontWeight:600,marginBottom:6 }}>Join {teamLabel}</h2>
            <p style={{ color:'var(--text-2)', fontSize:13, marginBottom:22, lineHeight:1.6 }}>
              Create your account to accept the invitation. Your email is already set from the invite.
            </p>
            <form onSubmit={handleRegister} style={{ display:'flex', flexDirection:'column', gap:14, textAlign:'left' }}>
              <div>
                <label className="label" htmlFor="invite-email">Invited email</label>
                <input id="invite-email" className="input" type="email" value={invitedEmail}
                  readOnly disabled aria-readonly="true" style={{ opacity:.75, cursor:'not-allowed' }} />
              </div>
              <div>
                <label className="label" htmlFor="invite-username">Username</label>
                <input id="invite-username" className="input" placeholder="cooldev_2025" autoComplete="username"
                  value={regForm.username} onChange={e => setRegForm(f => ({ ...f, username: e.target.value }))}
                  style={{ width:'100%' }} minLength={3} required />
              </div>
              <div>
                <label className="label" htmlFor="invite-password">Password</label>
                <div style={{ position:'relative' }}>
                  <input id="invite-password" className="input" type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters" autoComplete="new-password" value={regForm.password}
                    onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                    required minLength={6} style={{ width:'100%', paddingRight:72 }} />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', padding:5, display:'flex' }}>
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
                  </button>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="invite-confirm">Confirm password</label>
                <input id="invite-confirm" className="input" type="password" placeholder="Repeat your password"
                  autoComplete="new-password" value={regForm.confirmPassword}
                  onChange={e => setRegForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  required minLength={6} style={{ width:'100%' }} />
              </div>
              {message && <div role="alert" className="warn-box" style={{ fontSize:12.5 }}>{message}</div>}
              <button type="submit" className="btn-primary" disabled={busy} style={{ width:'100%', justifyContent:'center', padding:12, marginTop:4 }}>
                {busy ? <Spinner size={16} color="#fff" /> : <>Create Account & Join Team <Icon name="arrowR" size={14} /></>}
              </button>
            </form>
          </>
        )}

        {status === 'login' && (
          <>
            <div className="empty-icon" style={{ color:'var(--accent)', background:'var(--accent-soft)',borderColor:'var(--accent-border)' }}>
              <Icon name="mail" size={24} />
            </div>
            <h2 style={{ fontSize:19,fontWeight:600,marginBottom:6 }}>Sign in to join {teamLabel}</h2>
            <p style={{ color:'var(--text-2)', fontSize:13, marginBottom:22, lineHeight:1.6 }}>
              You already have an account. Sign in with the invited email to accept this invitation.
            </p>
            <form onSubmit={handleLogin} style={{ display:'flex', flexDirection:'column', gap:14, textAlign:'left' }}>
              <div>
                <label className="label" htmlFor="invite-login-email">Email</label>
                <input id="invite-login-email" className="input" type="email" value={invitedEmail}
                  readOnly disabled aria-readonly="true" style={{ opacity:.75, cursor:'not-allowed' }} />
              </div>
              <div>
                <label className="label" htmlFor="invite-login-password">Password</label>
                <input id="invite-login-password" className="input" type="password" autoComplete="current-password"
                  placeholder="••••••••" value={loginPassword} onChange={e => setLoginPassword(e.target.value)}
                  required style={{ width:'100%' }} />
              </div>
              {message && <div role="alert" className="warn-box" style={{ fontSize:12.5 }}>{message}</div>}
              <button type="submit" className="btn-primary" disabled={busy} style={{ width:'100%', justifyContent:'center', padding:12 }}>
                {busy ? <Spinner size={16} color="#fff" /> : <>Sign In & Join Team <Icon name="arrowR" size={14} /></>}
              </button>
            </form>
          </>
        )}

        {status === 'mismatch' && (
          <>
            <div className="empty-icon" style={{ color:'var(--amber)', background:'var(--amber-soft)',borderColor:'var(--amber-border)' }}>
              <Icon name="alert" size={24} />
            </div>
            <h2 style={{ fontSize:19,fontWeight:600,marginBottom:10 }}>Different account signed in</h2>
            <p style={{ color:'var(--text-2)', fontSize:13.5, marginBottom:20, lineHeight:1.6 }}>
              You are currently signed in as <strong translate="no">{currentEmail}</strong>, but this invitation was sent to{' '}
              <strong translate="no">{invitedEmail}</strong>. Sign out and sign in with the invited address to join <strong translate={preview?.team_name ? 'no' : undefined}>{teamLabel}</strong>.
            </p>
            {message && <p style={{ color:'var(--amber)', fontSize:12.5, marginBottom:16 }}>{message}</p>}
            <button type="button" className="btn-primary" onClick={handleSignOut} style={{ width:'100%', justifyContent:'center' }}>
              Sign Out & Switch Account
            </button>
          </>
        )}
      </div>
    </div>
  )
}
