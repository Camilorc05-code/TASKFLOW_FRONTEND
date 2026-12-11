import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { getProfile } from '../services/api'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => localStorage.getItem('taskflow_user'))
  const [email, setEmail] = useState(() => localStorage.getItem('taskflow_email') || '')
  const [token, setToken] = useState(() => localStorage.getItem('taskflow_token'))
  const [sessionExpired, setSessionExpired] = useState(false)

  const clearSession = useCallback((expired = false) => {
    localStorage.removeItem('taskflow_user')
    localStorage.removeItem('taskflow_email')
    localStorage.removeItem('taskflow_token')
    setUser(null)
    setEmail('')
    setToken(null)
    setSessionExpired(expired)
  }, [])

  const logIn = (username, accessToken, userEmail = '') => {
    localStorage.setItem('taskflow_user', username)
    localStorage.setItem('taskflow_token', accessToken)
    if (userEmail) localStorage.setItem('taskflow_email', userEmail)
    else localStorage.removeItem('taskflow_email')

    setUser(username)
    setEmail(userEmail)
    setToken(accessToken)
    setSessionExpired(false)
  }

  const updateUser = (username, userEmail, accessToken) => {
    setUser(username)
    localStorage.setItem('taskflow_user', username)
    if (userEmail !== undefined) {
      setEmail(userEmail)
      if (userEmail) localStorage.setItem('taskflow_email', userEmail)
      else localStorage.removeItem('taskflow_email')
    }
    // El backend emite un token nuevo al cambiar el email.
    if (accessToken) {
      setToken(accessToken)
      localStorage.setItem('taskflow_token', accessToken)
    }
  }

  const logOut = () => {
    clearSession(false)
    // Las rutas protegidas redirigen solas al login; evitamos recargar la app.
  }

  // Token vencido o inválido: apiFetch avisa y cerramos la sesión sin recargar.
  useEffect(() => {
    const onUnauthorized = () => clearSession(true)
    window.addEventListener('taskflow:unauthorized', onUnauthorized)
    return () => window.removeEventListener('taskflow:unauthorized', onUnauthorized)
  }, [clearSession])

  // Mantiene la sesión sincronizada entre pestañas.
  useEffect(() => {
    const sync = (event) => {
      if (event.key && !event.key.startsWith('taskflow_')) return
      const nextToken = localStorage.getItem('taskflow_token')
      setUser(localStorage.getItem('taskflow_user'))
      setEmail(localStorage.getItem('taskflow_email') || '')
      setToken(nextToken)
      if (!nextToken) setSessionExpired(false)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Completa email/usuario en sesiones creadas con versiones anteriores.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    getProfile()
      .then(data => {
        if (cancelled || !data?.user) return
        updateUser(data.user.username, data.user.email)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [token])

  return (
    <Ctx.Provider
      value={{
        user,
        email,
        token,
        logIn,
        logOut,
        updateUser,
        sessionExpired,
        clearSession,
        isAuthenticated: !!token
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => useContext(Ctx)
