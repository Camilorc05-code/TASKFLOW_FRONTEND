import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { NAV_ITEMS } from '../../utils/constants'
import { useMobile } from '../../hooks/useMobile'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'
import { storage } from '../../services/storage'

const COLLAPSED_KEY = 'taskflow_sidebar_collapsed'
const NAV_GROUPS = [
  { label: 'Workspace', items: NAV_ITEMS.slice(0, 4) },
  { label: 'Plan & Manage', items: NAV_ITEMS.slice(4) },
]

export default function Sidebar() {
  const { user, logOut }  = useAuth()
  const location          = useLocation()
  const isMobile          = useMobile(768)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed]   = useState(() => storage.get(COLLAPSED_KEY) === 'true')

  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (e) => { if (e.key === 'Escape') setMobileOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const toggleCollapse = () => {
    const next = !collapsed
    setCollapsed(next)
    storage.set(COLLAPSED_KEY, String(next))
  }

  const SidebarContent = ({ forMobile = false }) => {
    const compact = collapsed && !forMobile
    return (
      <>
        {/* Brand */}
        <div style={{
          padding: compact ? '18px 0' : '20px 16px 18px',
          borderBottom:'1px solid var(--border)',
          display:'flex',alignItems:'center',justifyContent: compact ? 'center' : 'space-between',
          position:'relative',
        }}>
          <div style={{ display:'flex',alignItems:'center',gap:10,overflow:'hidden' }}>
            <div className="brand-mark" style={{
              width:32,height:32,borderRadius:9,
              display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',flexShrink:0,
            }}>
              <Icon name="bolt" size={17} strokeWidth={2} />
            </div>
            {!compact && (
              <div style={{ minWidth:0 }}>
                <div style={{ fontSize:15,fontWeight:650,color:'var(--text)',letterSpacing:'-.02em',lineHeight:1.2 }}>TaskFlow</div>
                <div style={{ fontSize:10,color:'var(--text-3)',letterSpacing:'.08em',fontWeight:600 }}>WORKSPACE</div>
              </div>
            )}
          </div>

          {forMobile && (
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu"
              style={{ background:'none',border:'none',color:'var(--text-2)',cursor:'pointer',padding:6,borderRadius:6,display:'flex' }}>
              <Icon name="close" size={18} />
            </button>
          )}

          {!forMobile && (
            <button
              type="button" onClick={toggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              style={{
                background:'var(--surface)',border:'1px solid var(--border)',
                borderRadius:'var(--radius)',color:'var(--text-2)',cursor:'pointer',
                transition:'border-color .15s,color .15s',flexShrink:0,
                width:28,height:28,display:'flex',alignItems:'center',justifyContent:'center',
              }}>
              <Icon name={collapsed ? 'chevronR' : 'chevronL'} size={14} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav aria-label="Main navigation"
          className={compact ? 'sidebar-compact' : undefined}
          style={{ flex:1, padding: compact ? '14px 8px' : '16px 10px', overflowY:'auto' }}>
          {NAV_GROUPS.map((group, gi) => (
            <div key={group.label} style={{ marginBottom: gi < NAV_GROUPS.length - 1 ? 14 : 0 }}>
              {!compact && <div className="nav-group-label">{group.label}</div>}
              {group.items.map(item => (
                <NavLink
                  key={item.id} to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  style={{ justifyContent: compact ? 'center' : 'flex-start' }}
                  title={compact ? item.label : undefined}>
                  <Icon name={item.icon} size={17} />
                  {!compact && item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: compact ? '12px 8px' : '12px 10px', borderTop:'1px solid var(--border)' }}>
          {compact ? (
            <div style={{ display:'flex',flexDirection:'column',gap:8,alignItems:'center' }}>
              <Avatar name={user} size={32} style={{ cursor:'default' }} />
              <button onClick={logOut} title="Sign Out" aria-label="Sign Out"
                style={{ background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--radius)',color:'var(--text-2)',cursor:'pointer',width:32,height:32,display:'flex',alignItems:'center',justifyContent:'center',transition:'color .15s,border-color .15s' }}>
                <Icon name="logout" size={15} />
              </button>
            </div>
          ) : (
            <>
              <div className="sidebar-user" style={{ display:'flex',alignItems:'center',gap:10,padding:'9px 10px',marginBottom:8 }}>
                <Avatar name={user} size={30} style={{ boxShadow:'0 0 0 2px var(--surface), 0 0 0 3px var(--border-2)' }} />
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:13,fontWeight:600,color:'var(--text)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{user}</div>
                  <div style={{ fontSize:11,color:'var(--text-3)' }}>Workspace member</div>
                </div>
                <span className="badge-dot" style={{ background:'var(--green)', boxShadow:'0 0 0 3px var(--green-soft)' }} aria-hidden="true" />
              </div>
              <button className="btn-ghost" onClick={logOut} style={{ width:'100%',fontSize:12,padding:'7px 10px' }}>
                <Icon name="logout" size={14} /> Sign Out
              </button>
            </>
          )}
        </div>
      </>
    )
  }

  return (
    <>
      {!isMobile && (
        <aside style={{
          width: collapsed ? 68 : 'var(--sidebar-w)',
          background:'var(--sidebar-bg)', borderRight:'1px solid var(--border)',
          display:'flex',flexDirection:'column',height:'100vh',position:'sticky',top:0,flexShrink:0,
          transition:'width .2s ease', overflow:'hidden',
        }}>
          <SidebarContent forMobile={false} />
        </aside>
      )}

      {isMobile && (
        <>
          <div className="mobile-topbar">
            <div className="mobile-topbar-logo">
              <div style={{ width:28,height:28,borderRadius:8,background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}>
                <Icon name="bolt" size={15} strokeWidth={2} />
              </div>
              <span style={{ fontSize:15,fontWeight:650,letterSpacing:'-.02em' }}>TaskFlow</span>
            </div>
            <div style={{ display:'flex',alignItems:'center',gap:10 }}>
              <Avatar name={user} size={28} />
              <button type="button" className="mobile-menu-btn" onClick={() => setMobileOpen(true)}
                aria-label="Open menu" aria-expanded={mobileOpen} aria-controls="mobile-drawer">
                <Icon name="menu" size={20} />
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div aria-hidden="true" onClick={() => setMobileOpen(false)} className="drawer-overlay" />
          )}

          <aside id="mobile-drawer" aria-label="Menu" aria-hidden={!mobileOpen}
            style={{
              position:'fixed',top:0,left:0,height:'100vh',width:'var(--sidebar-w)',
              background:'var(--sidebar-bg)',borderRight:'1px solid var(--border)',
              display:'flex',flexDirection:'column',zIndex:200,
              transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
              visibility: mobileOpen ? 'visible' : 'hidden',
              transition:'transform .24s ease, visibility .24s',
              boxShadow: mobileOpen ? '8px 0 32px rgba(0,0,0,.5)' : 'none',
            }}>
            <SidebarContent forMobile={true} />
          </aside>
        </>
      )}
    </>
  )
}
