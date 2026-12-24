import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { login, requestPasswordReset, confirmPasswordReset } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/ui/Spinner'
import { AuthShell } from '../components/AuthShell'
import { storage } from '../services/storage'
import { safeRedirectPath } from '../utils/helpers'
import Icon from '../components/ui/Icon'

export default function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { logIn } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })
  const [showForgot, setShowForgot] = useState(false)
  const sessionExpired = params.get('expired') === '1'

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.email || !form.password) { toast('Please fill all fields', 'warn'); return }
    setLoading(true)
    try {
      const data = await login(form.email, form.password)
      logIn(data.user.username, data.access_token, data.user.email, data.user.id)
      toast(`Welcome back, ${data.user.username}!`)

      // Si venía de una invitación, continuar ese flujo.
      const pendingInvite = params.get('token') || storage.get('taskflow_pending_invite')
      if (pendingInvite) {
        navigate(`/invite/accept?token=${encodeURIComponent(pendingInvite)}`, { replace: true })
      } else {
        navigate(safeRedirectPath(params.get('redirect')), { replace: true })
      }
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  if (showForgot) return <ForgotPassword onBack={() => setShowForgot(false)} />

  return (
    <AuthShell title="Welcome back" sub="Sign in to your workspace">
      <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:18 }}>
        {sessionExpired && (
          <div role="status" className="warn-box" style={{ display:'flex',alignItems:'center',gap:9 }}>
            <Icon name="alert" size={15} /> Your session expired. Please sign in again.
          </div>
        )}
        <div>
          <label className="label" htmlFor="login-email">Email</label>
          <input id="login-email" className="input" type="email" name="email" autoComplete="email"
            placeholder="you@example.com" value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))} autoFocus required />
        </div>
        <div>
          <label className="label" htmlFor="login-password">Password</label>
          <div style={{ position:'relative' }}>
            <input id="login-password" className="input" type={showPassword ? 'text' : 'password'}
              name="password" autoComplete="current-password" placeholder="••••••••"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required style={{ paddingRight:72 }} />
            <button type="button" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', padding:5, display:'flex', transition:'color .14s' }}
              onMouseEnter={e=>e.currentTarget.style.color='var(--text)'}
              onMouseLeave={e=>e.currentTarget.style.color='var(--text-3)'}>
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
            </button>
          </div>
          <div style={{ textAlign:'right', marginTop:8 }}>
            <button type="button" onClick={() => setShowForgot(true)}
              style={{ background:'none', border:'none', color:'var(--text-2)', cursor:'pointer', fontSize:13, fontFamily:"'Inter',sans-serif", transition:'color .15s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-2)'}>
              Forgot password?
            </button>
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={loading}
          style={{ width:'100%', justifyContent:'center', padding:12, marginTop:4 }}>
          {loading ? <Spinner size={16} color="#fff" /> : 'Sign In'}
        </button>
      </form>
      <p style={{ textAlign:'center', marginTop:24, color:'var(--text-2)', fontSize:14 }}>
        Don't have an account?{' '}
        <Link to="/register" style={{ color:'var(--accent)', fontWeight:600 }}>Create one</Link>
      </p>
    </AuthShell>
  )
}

/* ── Forgot Password flow ────────────────────────────────────────────────── */
function ForgotPassword({ onBack }) {
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [newPass, setNewPass] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRequest = async (event) => {
    event?.preventDefault()
    if (!email.trim()) { toast('Enter your email', 'warn'); return }
    setLoading(true)
    try {
      const res = await requestPasswordReset(email)
      toast(res.message || 'If that email exists, a reset link was sent')
      if (res.reset_token) setToken(res.reset_token)
      setStep(2)
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  const handleReset = async (event) => {
    event?.preventDefault()
    if (!token || !newPass) { toast('Fill all fields', 'warn'); return }
    if (newPass.length < 6) { toast('Password must be at least 6 characters', 'warn'); return }
    setLoading(true)
    try {
      await confirmPasswordReset(token, newPass)
      toast('Password reset successfully! You can now sign in.')
      onBack()
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  return (
    <AuthShell
      title="Reset Password"
      sub={step === 1 ? 'We will send a reset link to your email' : 'Enter the token from the email and your new password'}>
      <form onSubmit={step === 1 ? handleRequest : handleReset} style={{ display:'flex', flexDirection:'column', gap:16 }}>
        {step === 1 ? (
          <>
            <div>
              <label className="label" htmlFor="reset-email">Email Address</label>
              <input id="reset-email" className="input" type="email" autoComplete="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} autoFocus required />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Spinner size={16} color="#fff" /> : <>Send Reset Link <Icon name="arrowR" size={14} /></>}
            </button>
          </>
        ) : (
          <>
            <p style={{ fontSize:13, color:'var(--text-2)', lineHeight:1.5 }}>
              If an account exists for <strong>{email}</strong>, you will receive an email with a reset
              token. Paste it below.
            </p>
            <div>
              <label className="label" htmlFor="reset-token">Reset Token</label>
              <input id="reset-token" className="input" autoComplete="one-time-code" placeholder="Paste your reset token here" value={token}
                onChange={e => setToken(e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="reset-new-password">New Password</label>
              <input id="reset-new-password" className="input" type="password" autoComplete="new-password"
                placeholder="At least 6 characters" value={newPass}
                onChange={e => setNewPass(e.target.value)} required />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Spinner size={16} color="#fff" /> : <>Reset Password <Icon name="lock" size={14} /></>}
            </button>
          </>
        )}
        <button type="button" onClick={onBack} className="btn-ghost" style={{ width:'100%', justifyContent:'center' }}>
          <Icon name="arrowL" size={14} /> Back to Sign In
        </button>
      </form>
    </AuthShell>
  )
}
