import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { STATUS_CONFIG, NAV_ITEMS } from '../utils/constants'
import Icon from '../components/ui/Icon'

const FEATURES = [
  { icon: 'code',   title: 'FastAPI Backend',    desc: 'Built on FastAPI with PostgreSQL for fast, reliable performance.' },
  { icon: 'shield', title: 'JWT Authentication', desc: 'Secure login with bcrypt password hashing and token-based auth.' },
  { icon: 'users',  title: 'Team Collaboration', desc: 'Create teams, invite members by email, and work together on projects.' },
  { icon: 'board',  title: 'Kanban Boards',      desc: 'Organize tasks across To Do, In Progress, and Done columns.' },
  { icon: 'target', title: 'Task Assignment',    desc: 'Assign tasks to team members and track who is working on what.' },
  { icon: 'box',    title: 'Docker Support',     desc: 'Run the whole stack locally with Docker Compose.' },
]

const MOCK_NAV = NAV_ITEMS.slice(0, 4)

export default function LandingPage() {
  const navigate = useNavigate()
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <main style={{ minHeight:'100vh', background:'var(--bg)', overflowX:'hidden' }}>

      {/* ── Navbar ── */}
      <nav className="landing-nav" style={{
        position:'fixed',top:0,left:0,right:0,zIndex:100,
        display:'flex',alignItems:'center',justifyContent:'space-between',
        padding:'14px 40px',backdropFilter:'blur(12px)',
        background:'rgba(11,14,20,.88)',
        borderBottom:`1px solid ${scrollY > 20 ? 'var(--border)' : 'var(--border-subtle)'}`,
        transition:'border-color .2s',
      }}>
        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
          <div style={{
            width:30,height:30,borderRadius:8,
            background:'linear-gradient(180deg,#7C9DFF 0%,var(--accent-2) 100%)',
            border:'1px solid rgba(255,255,255,.14)',
            display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',
          }}>
            <Icon name="bolt" size={16} strokeWidth={2} />
          </div>
          <span style={{ fontSize:16,fontWeight:650,color:'var(--text)',letterSpacing:'-.02em' }}>TaskFlow</span>
        </div>
        <div className="landing-nav-links" style={{ display:'flex',gap:10 }}>
          <button className="btn-ghost" onClick={() => navigate('/login')}>Sign In</button>
          <button className="btn-primary" onClick={() => navigate('/register')}>Get started</button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero-section" style={{
        position:'relative',textAlign:'center',padding:'150px 24px 84px',
        maxWidth:940,margin:'0 auto',
      }}>
        <div className="a-fadeup" style={{ animationDelay:'.04s' }}>
          <div style={{
            display:'inline-flex',alignItems:'center',gap:8,padding:'6px 13px',borderRadius:100,
            border:'1px solid var(--border)',background:'var(--surface)',
            fontSize:12,color:'var(--text-2)',marginBottom:30,
          }}>
            <span className="badge-dot" style={{ background:'var(--green)' }} />
            FastAPI · PostgreSQL · Docker · React
          </div>
        </div>
        <h1 className="a-fadeup hero-title" style={{
          fontSize:'clamp(38px,5.5vw,60px)',fontWeight:650,lineHeight:1.1,
          marginBottom:20,animationDelay:'.08s',letterSpacing:'-.035em',color:'var(--text)',
        }}>
          Project management<br/>for product teams.
        </h1>
        <p className="a-fadeup" style={{
          fontSize:16,color:'var(--text-2)',lineHeight:1.7,
          maxWidth:560,margin:'0 auto 34px',animationDelay:'.12s',
        }}>
          Organize work, track tasks, and coordinate teams with a clear, focused workflow.
        </p>
        <div className="a-fadeup hero-cta" style={{
          display:'flex',gap:12,justifyContent:'center',flexWrap:'wrap',animationDelay:'.16s',
        }}>
          <button className="btn-primary" onClick={() => navigate('/register')} style={{ padding:'11px 22px' }}>
            Get started <Icon name="arrowR" size={15} />
          </button>
          <button className="btn-ghost" onClick={() => navigate('/login')} style={{ padding:'11px 22px' }}>
            Sign in
          </button>
        </div>

        <div className="a-fadeup hero-stats" style={{
          display:'flex',gap:32,justifyContent:'center',marginTop:52,flexWrap:'wrap',animationDelay:'.2s',
        }}>
          {[['Open source','Self-host or deploy'],['Secure auth','JWT-based sessions'],['Team-ready','Projects, tasks, boards']].map(([title,sub])=>(
            <div key={title} style={{ textAlign:'left',minWidth:150 }}>
              <div style={{ fontSize:13,fontWeight:600,marginBottom:3,color:'var(--text)' }}>{title}</div>
              <div style={{ fontSize:12,color:'var(--text-2)' }}>{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Browser mockup ── */}
      <section className="browser-mockup" style={{ position:'relative',maxWidth:1120,margin:'0 auto 110px',padding:'0 24px' }}>
        <div className="a-fadeup mock-window" style={{ animationDelay:'.25s' }}>
          <div className="mock-bar">
            <div style={{ display:'flex',gap:6 }}>
              {['var(--red)','var(--amber)','var(--green)'].map(c=><div key={c} style={{ width:10,height:10,borderRadius:'50%',background:c,opacity:.8 }}/>)}
            </div>
            <div className="mock-addr">taskflow.app/board</div>
          </div>
          <div className="mock-body">
            <div className="mock-side">
              <div style={{ display:'flex',alignItems:'center',gap:7,padding:'5px 8px 14px' }}>
                <div style={{ width:22,height:22,borderRadius:6,background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}>
                  <Icon name="bolt" size={12} strokeWidth={2} />
                </div>
                <span style={{ fontSize:12,fontWeight:600,color:'var(--text)' }}>TaskFlow</span>
              </div>
              {MOCK_NAV.map((item, i) => (
                <div key={item.id} className={`mock-nav-item ${i===1?'active':''}`}>
                  <Icon name={item.icon} size={13} /> {item.label}
                </div>
              ))}
            </div>
            {Object.entries(STATUS_CONFIG).map(([st, cfg])=>(
              <div key={st} className="mock-col">
                <div style={{
                  padding:'11px 13px',background:cfg.badge,borderBottom:`1px solid ${cfg.border}`,
                  display:'flex',alignItems:'center',gap:7,
                }}>
                  <span className="badge-dot" style={{ background:cfg.dot }} />
                  <span style={{ fontSize:10.5,fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',color:cfg.text }}>{cfg.label}</span>
                </div>
                <div style={{ padding:10,display:'flex',flexDirection:'column',gap:8 }}>
                  {[72,54,66].slice(0, st==='done'?3:2).map((h,i)=>(
                    <div key={i} className="skeleton" style={{ height:h,borderRadius:8 }}/>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section style={{ position:'relative',maxWidth:1120,margin:'0 auto 110px',padding:'0 24px' }}>
        <div style={{ textAlign:'center',marginBottom:48 }}>
          <h2 className="a-fadeup" style={{ fontSize:'clamp(28px,4vw,40px)',fontWeight:650,letterSpacing:'-.03em',marginBottom:12 }}>
            Everything to ship faster
          </h2>
          <p className="a-fadeup" style={{ fontSize:15,color:'var(--text-2)',animationDelay:'.06s' }}>
            Open source task management built with FastAPI and React.
          </p>
        </div>
        <div className="features-grid" style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(290px,1fr))',gap:16 }}>
          {FEATURES.map((f, i) => (
            <div key={f.title} className="landing-feature a-fadeup" style={{ animationDelay:`${.04*i}s` }}>
              <div className="feature-icon"><Icon name={f.icon} size={18} /></div>
              <h3 style={{ fontSize:15,fontWeight:600,marginBottom:7,letterSpacing:'-.01em' }}>{f.title}</h3>
              <p style={{ color:'var(--text-2)',lineHeight:1.65,fontSize:13 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ position:'relative',textAlign:'center',padding:'20px 24px 120px' }}>
        <div className="cta-box card a-fadeup" style={{
          display:'inline-block',padding:'40px 36px',maxWidth:620,width:'100%',boxShadow:'var(--shadow-md)',
        }}>
          <h2 style={{ fontSize:'clamp(24px,3.5vw,30px)',fontWeight:650,marginBottom:10,letterSpacing:'-.025em' }}>
            Ready to get organized?
          </h2>
          <p style={{ fontSize:14,color:'var(--text-2)',marginBottom:24,lineHeight:1.6 }}>
            Create an account and start managing projects with your team.
          </p>
          <div className="hero-cta" style={{ display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap' }}>
            <button className="btn-primary" onClick={() => navigate('/register')}>Create account</button>
            <button className="btn-ghost" onClick={() => navigate('/login')}>Sign in</button>
          </div>
        </div>
      </section>
    </main>
  )
}
