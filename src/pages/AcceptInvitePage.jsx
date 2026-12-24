import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from '../components/ui/Spinner'
import Icon from '../components/ui/Icon'
import { acceptInvite } from '../services/api'
import { storage } from '../services/storage'

export default function AcceptInvitePage() {
  const [params]        = useSearchParams()
  const token           = params.get('token')
  const navigate        = useNavigate()
  const { isAuthenticated, checking } = useAuth()
  const [status,  setStatus]  = useState('loading')   // loading | success | error | needs_login
  const [message, setMessage] = useState('')
  const requestRef      = useRef(null)
  const redirectTimer   = useRef(null)

  useEffect(() => {
    if (checking) return
    if (!token) { setStatus('error'); setMessage('Invalid invite link — no token found.'); return }

    if (!isAuthenticated) {
      // Guardamos el token para aceptarlo después del login/registro.
      storage.set('taskflow_pending_invite', token)
      setStatus('needs_login')
      return
    }

    // Reutiliza la misma promesa si el efecto se repite (React StrictMode).
    if (!requestRef.current || requestRef.current.token !== token) {
      requestRef.current = { token, promise: acceptInvite(token) }
    }

    let cancelled = false
    setStatus('loading')
    requestRef.current.promise
      .then((data) => {
        if (cancelled) return
        storage.remove('taskflow_pending_invite')
        setStatus('success')
        setMessage(data.message || 'You have joined the team!')
        redirectTimer.current = window.setTimeout(() => navigate('/teams', { replace: true }), 2200)
      })
      .catch((e) => {
        if (cancelled) return
        // Si ya era miembro, el resultado práctico es el mismo: puede entrar.
        if (e.status === 400 && /already a member/i.test(e.message)) {
          storage.remove('taskflow_pending_invite')
          setStatus('success')
          setMessage('You are already a member of this team.')
          redirectTimer.current = window.setTimeout(() => navigate('/teams', { replace: true }), 1800)
          return
        }
        // Invitación inválida/expirada/de otro email: no reintentar en cada login.
        if (e.status >= 400 && e.status < 500) storage.remove('taskflow_pending_invite')
        setStatus('error')
        setMessage(e.message)
      })

    return () => {
      cancelled = true
      if (redirectTimer.current) window.clearTimeout(redirectTimer.current)
    }
  }, [token, isAuthenticated, checking, navigate])

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:24 }}>
      <div className="card a-scale" style={{ padding:'36px 32px', maxWidth:430, width:'100%', textAlign:'center', boxShadow:'var(--shadow-lg)' }}>

        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginBottom:28 }}>
          <div aria-hidden="true" style={{
            width:36,height:36,borderRadius:10,
            background:'linear-gradient(180deg,#7C9DFF 0%,var(--accent-2) 100%)',
            border:'1px solid rgba(255,255,255,.14)',
            display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',
          }}>
            <Icon name="bolt" size={18} strokeWidth={2} />
          </div>
          <span style={{ fontSize:18,fontWeight:650,letterSpacing:'-.02em' }}>TaskFlow</span>
        </div>

        {/* Loading */}
        {status === 'loading' && (
          <>
            <div style={{ marginBottom:18 }}><Spinner size={36} /></div>
            <h2 style={{ fontSize:18,fontWeight:600,marginBottom:6 }}>Accepting invitation...</h2>
            <p style={{ color:'var(--text-2)', fontSize:13 }}>Just a moment</p>
          </>
        )}

        {/* Success */}
        {status === 'success' && (
          <>
            <div className="empty-icon" style={{ background:'var(--green-soft)',borderColor:'var(--green-border)',color:'var(--green)' }}>
              <Icon name="checkCircle" size={26} />
            </div>
            <h2 style={{ fontSize:20,fontWeight:600,marginBottom:10,color:'var(--green)' }}>You're in!</h2>
            <p style={{ color:'var(--text-2)', fontSize:13.5, marginBottom:22, lineHeight:1.6 }}>{message}</p>
            <div style={{ display:'flex', gap:8, alignItems:'center', justifyContent:'center', marginBottom:20, color:'var(--text-2)', fontSize:12 }}>
              <Spinner size={13} color="var(--green)" /> Redirecting to Teams...
            </div>
            <button className="btn-primary" onClick={() => navigate('/teams')} style={{ width:'100%', justifyContent:'center' }}>
              Go to Teams <Icon name="arrowR" size={14} />
            </button>
          </>
        )}

        {/* Needs login */}
        {status === 'needs_login' && (
          <>
            <div className="empty-icon" style={{ color:'var(--accent)', background:'var(--accent-soft)',borderColor:'var(--accent-border)' }}>
              <Icon name="mail" size={24} />
            </div>
            <h2 style={{ fontSize:19,fontWeight:600,marginBottom:10 }}>You've been invited!</h2>
            <p style={{ color:'var(--text-2)', fontSize:13.5, marginBottom:24, lineHeight:1.6 }}>
              Sign in with the invited email address, or create an account with it, to accept this invitation. It will be applied automatically after you log in.
            </p>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <Link to={`/login?redirect=${encodeURIComponent('/invite/accept')}&token=${encodeURIComponent(token || '')}`}
                className="btn-primary" style={{ justifyContent:'center', textDecoration:'none' }}>
                Sign In to Accept
              </Link>
              <Link to={`/register?redirect=${encodeURIComponent('/invite/accept')}&token=${encodeURIComponent(token || '')}`}
                className="btn-ghost" style={{ justifyContent:'center', textDecoration:'none' }}>
                Create Account & Accept
              </Link>
            </div>
          </>
        )}

        {/* Error */}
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
      </div>
    </div>
  )
}
