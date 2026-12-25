import { Link } from 'react-router-dom'
import Icon from './ui/Icon'

export function AuthShell({ title, sub, children }) {
  return (
    <main className="auth-shell" style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      padding:24, position:'relative', background:'var(--bg)',
    }}>
      <div className="a-scale" style={{ width:'100%', maxWidth:420, position:'relative', zIndex:1 }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <Link to="/" style={{ display:'inline-flex', alignItems:'center', gap:10, marginBottom:22 }}>
            <div className="brand-mark" style={{
              width:38,height:38,borderRadius:10,
              display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',
            }}>
              <Icon name="bolt" size={19} strokeWidth={2} />
            </div>
            <span style={{ fontSize:18,fontWeight:650,letterSpacing:'-.025em',color:'var(--text)' }}>TaskFlow</span>
          </Link>
          <h1 style={{ fontSize:22,fontWeight:650,letterSpacing:'-.02em',marginBottom:6,color:'var(--text)' }}>{title}</h1>
          <p style={{ color:'var(--text-2)', fontSize:13, lineHeight:1.55 }}>{sub}</p>
        </div>

        <div className="auth-card card" style={{ padding:'28px 26px', boxShadow:'var(--shadow-lg), inset 0 1px 0 var(--hairline)', borderTop:'2px solid var(--accent)' }}>
          {children}
        </div>

        <p style={{ textAlign:'center', marginTop:22, fontSize:11, color:'var(--text-3)', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
          <Icon name="shield" size={12} /> TaskFlow · Secure workspace
        </p>
      </div>
    </main>
  )
}
