import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { confirmPasswordReset } from '../services/api'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/ui/Spinner'
import { AuthShell } from '../components/AuthShell'

export default function ResetPasswordPage() {
  const [params]  = useSearchParams()
  const navigate  = useNavigate()
  const { toast } = useToast()

  const [token, setToken]     = useState(params.get('token') || '')
  const [password, setPass]   = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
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
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div>
          <label className="label">Reset Token</label>
          <input className="input" placeholder="Paste your reset token" value={token}
            onChange={e => setToken(e.target.value)} />
        </div>
        <div>
          <label className="label">New Password</label>
          <input className="input" type="password" placeholder="At least 6 characters" value={password}
            onChange={e => setPass(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label">Confirm New Password</label>
          <input className="input" type="password" placeholder="Repeat new password" value={confirm}
            onChange={e => setConfirm(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>
        <button className="btn-primary" onClick={handleSubmit} disabled={loading}
          style={{ width:'100%', justifyContent:'center', padding:14 }}>
          {loading ? <Spinner size={18} color="#fff" /> : 'Reset Password'}
        </button>
        <Link to="/login" className="btn-ghost" style={{ justifyContent:'center', textDecoration:'none' }}>
          ← Back to Sign In
        </Link>
      </div>
    </AuthShell>
  )
}
