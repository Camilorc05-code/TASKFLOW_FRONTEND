import { useNavigate } from 'react-router-dom'
import Icon from '../components/ui/Icon'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div style={{
      minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',
      flexDirection:'column',gap:14,background:'var(--bg)',textAlign:'center',padding:24,
    }}>
      <div className="empty-icon" style={{ width:64,height:64,marginBottom:6 }}>
        <Icon name="search" size={28} />
      </div>
      <div style={{ fontSize:12,fontWeight:600,color:'var(--accent)',letterSpacing:'.1em' }}>404</div>
      <h1 style={{ fontSize:26,fontWeight:650,letterSpacing:'-.025em' }}>Page Not Found</h1>
      <p style={{ color:'var(--text-2)', fontSize:14, marginBottom:10 }}>The page you're looking for doesn't exist.</p>
      <button className="btn-primary" onClick={() => navigate('/')}>
        <Icon name="arrowL" size={15} /> Go Home
      </button>
    </div>
  )
}
