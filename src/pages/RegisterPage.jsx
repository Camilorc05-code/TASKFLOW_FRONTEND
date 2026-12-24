import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { register } from '../services/api'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/ui/Spinner'
import { AuthShell } from '../components/AuthShell'
import Icon from '../components/ui/Icon'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ username: '', email: '', password: '' })

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.username.trim() || !form.email.trim() || !form.password) { toast('Please fill all fields', 'warn'); return }
    if (form.username.trim().length < 3) { toast('Username must be at least 3 characters', 'warn'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { toast('Enter a valid email address', 'warn'); return }
    if (form.password.length < 6) { toast('Password must be at least 6 characters', 'warn'); return }
    setLoading(true)
    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      toast('Account created! Sign in to get started')

      // Conserva el contexto de invitación/redirect al pasar por el login.
      const query = new URLSearchParams()
      const redirect = params.get('redirect')
      const token = params.get('token')
      if (redirect) query.set('redirect', redirect)
      if (token) query.set('token', token)
      navigate(`/login${query.toString() ? `?${query.toString()}` : ''}`, { replace: true })
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }

  return (
    <AuthShell title="Create your account" sub="Start managing projects like a pro">
      <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div>
          <label className="label" htmlFor="register-username">Username</label>
          <input id="register-username" className="input" placeholder="cooldev_2025" autoComplete="username"
            value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} autoFocus required />
        </div>
        <div>
          <label className="label" htmlFor="register-email">Email</label>
          <input id="register-email" className="input" type="email" placeholder="you@example.com" autoComplete="email"
            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
        </div>
        <div>
          <label className="label" htmlFor="register-password">Password</label>
          <div style={{ position:'relative' }}>
            <input id="register-password" className="input" type={showPassword ? 'text' : 'password'}
              placeholder="At least 6 characters" autoComplete="new-password" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required style={{ paddingRight:72 }} />
            <button type="button" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{ position:'absolute', right:8, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-3)', cursor:'pointer', padding:5, display:'flex', transition:'color .14s' }}
              onMouseEnter={e=>e.currentTarget.style.color='var(--text)'}
              onMouseLeave={e=>e.currentTarget.style.color='var(--text-3)'}>
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
            </button>
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={loading} style={{ width:'100%', justifyContent:'center', padding:12, marginTop:4 }}>
          {loading ? <Spinner size={18} color="#fff" /> : 'Create Account'}
        </button>
      </form>
      <p style={{ textAlign:'center', marginTop:24, color:'var(--text-2)', fontSize:14 }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color:'var(--accent)', fontWeight:600 }}>Sign In</Link>
      </p>
    </AuthShell>
  )
}
