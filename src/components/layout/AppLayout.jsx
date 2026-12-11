import { useEffect } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'

const TITLES = {
  '/dashboard': 'Dashboard',
  '/board': 'Board',
  '/tasks': 'Tasks',
  '/calendar': 'Calendar',
  '/backlog': 'Backlog',
  '/teams': 'Teams',
  '/settings': 'Settings',
}

export default function AppLayout() {
  const { isAuthenticated, sessionExpired } = useAuth()
  const location = useLocation()

  useEffect(() => {
    const title = TITLES[location.pathname]
    document.title = title ? `${title} · TaskFlow` : 'TaskFlow — Project Management'
  }, [location.pathname])

  if (!isAuthenticated) {
    return <Navigate to={sessionExpired ? '/login?expired=1' : '/login'} replace />
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Sidebar />
      <main className="main-content" id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
