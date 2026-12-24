import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { confirmPasswordReset } from '../services/api'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/ui/Spinner'
import { AuthShell } from '../components/AuthShell'
import Icon from '../components/ui/Icon'

export default function ResetPasswordPage() {
  const [params]  = useSearchParams()
  const navigate  = useNavigate()
  const { toast } = useToast()

  const [token, setToken]     = useState(params.get('token') || '')
  const [password, setPass]   = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  const mismatch = confirm && password !== confirm

  const handleSubmit = async (event) => {
    event?.preventDefault()
    if (!token) { toast('Reset token is missing', 'warn'); return }
    if (!password) { toast('Enter a new password', 'warn'); return }
    if (password.length < 6) { toast('Password must be at least 6 characters', 'warn'); return }
    if (password !== confirm) { toast('Passwords do not match', 'warn'); return }

    setLoading(true)
    try {
      await confirmPasswordReset(token, password)
      toast('Password reset successfully! You can now sign in.')
      navigate('/login')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Choose a new password" sub="Your reset link is valid for a limited time">
      <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div>
          <label className="label" htmlFor="reset-page-token">Reset Token</label>
          <input id="reset-page-token" className="input" autoComplete="one-time-code" placeholder="Paste your reset token"
            value={token} onChange={e => setToken(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="reset-page-password">New Password</label>
          <input id="reset-page-password" className="input" type="password" autoComplete="new-password"
            placeholder="At least 6 characters" value={password}
            onChange={e => setPass(e.target.value)} autoFocus required />
        </div>
        <div>
          <label className="label" htmlFor="reset-page-confirm">Confirm New Password</label>
          <input id="reset-page-confirm" className="input" type="password" autoComplete="new-password"
            placeholder="Repeat new password" value={confirm}
            onChange={e => setConfirm(e.target.value)} required
            aria-invalid={!!mismatch}
            aria-describedby={mismatch ? 'reset-page-mismatch' : undefined} />
          {mismatch && (
            <p id="reset-page-mismatch" role="alert" style={{ fontSize:12, color:'var(--red)', marginTop:5, display:'flex',alignItems:'center',gap:5 }}>
              <Icon name="alert" size={12} /> Passwords do not match
            </p>
          )}
        </div>
        <button type="submit" className="btn-primary" disabled={loading}
          style={{ width:'100%', justifyContent:'center', padding:12 }}>
          {loading ? <Spinner size={16} color="#fff" /> : 'Reset Password'}
        </button>
        <Link to="/login" className="btn-ghost" style={{ justifyContent:'center', textDecoration:'none' }}>
          <Icon name="arrowL" size={14} /> Back to Sign In
        </Link>
      </form>
    </AuthShell>
  )
}
