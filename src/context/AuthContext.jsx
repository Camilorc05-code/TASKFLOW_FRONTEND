import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { getProfile } from '../services/api'
import { storage } from '../services/storage'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => storage.get('taskflow_user'))
  const [email, setEmail] = useState(() => storage.get('taskflow_email') || '')
  const [userId, setUserId] = useState(() => {
    const raw = storage.get('taskflow_user_id')
    const n = raw ? Number(raw) : null
    return Number.isFinite(n) ? n : null
  })
  const [token, setToken] = useState(() => storage.get('taskflow_token'))
  const [checking, setChecking] = useState(() => Boolean(storage.get('taskflow_token')))
  const [sessionExpired, setSessionExpired] = useState(false)

  const clearSession = useCallback((expired = false) => {
    storage.remove('taskflow_user')
    storage.remove('taskflow_email')
    storage.remove('taskflow_user_id')
    storage.remove('taskflow_token')
    setUser(null)
    setEmail('')
    setUserId(null)
    setToken(null)
    setSessionExpired(expired)
    setChecking(false)
  }, [])

  const logIn = (username, accessToken, userEmail = '', id = null) => {
    storage.set('taskflow_user', username)
    storage.set('taskflow_token', accessToken)
    if (userEmail) storage.set('taskflow_email', userEmail)
    else storage.remove('taskflow_email')
    if (id !== null && id !== undefined) storage.set('taskflow_user_id', String(id))
    else storage.remove('taskflow_user_id')

    setUser(username)
    setEmail(userEmail)
    setUserId(id !== null && id !== undefined ? Number(id) : null)
    setToken(accessToken)
    setSessionExpired(false)
  }

  const updateUser = (username, userEmail, accessToken, id = undefined) => {
    setUser(username)
    storage.set('taskflow_user', username)
    if (userEmail !== undefined) {
      setEmail(userEmail)
      if (userEmail) storage.set('taskflow_email', userEmail)
      else storage.remove('taskflow_email')
    }
    if (id !== undefined) {
      const next = id !== null ? Number(id) : null
      setUserId(Number.isFinite(next) ? next : null)
      if (next !== null && Number.isFinite(next)) storage.set('taskflow_user_id', String(next))
      else storage.remove('taskflow_user_id')
    }
    // El backend emite un token nuevo al cambiar el email.
    if (accessToken) {
      setToken(accessToken)
      storage.set('taskflow_token', accessToken)
    }
  }

  const logOut = () => clearSession(false)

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
      const nextToken = storage.get('taskflow_token')
      const rawId = storage.get('taskflow_user_id')
      const nextId = rawId ? Number(rawId) : null
      setUser(storage.get('taskflow_user'))
      setEmail(storage.get('taskflow_email') || '')
      setUserId(Number.isFinite(nextId) ? nextId : null)
      setToken(nextToken)
      if (!nextToken) {
        setSessionExpired(false)
        setChecking(false)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Un token guardado no basta para considerar la sesión válida: se comprueba
  // contra /profile antes de mostrar las rutas protegidas. Solo un 401 cierra
  // la sesión; un fallo de red no debe deslogear al usuario.
  useEffect(() => {
    if (!token) {
      setChecking(false)
      return
    }

    let cancelled = false
    setChecking(true)
    getProfile()
      .then(data => {
        if (cancelled) return
        if (!data?.user) {
          clearSession(true)
          return
        }
        updateUser(data.user.username, data.user.email, undefined, data.user.id)
      })
      .catch(error => {
        if (!cancelled && error?.status === 401) clearSession(true)
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })

    return () => { cancelled = true }
  }, [token, clearSession])

  return (
    <Ctx.Provider
      value={{
        user,
        email,
        userId,
        token,
        logIn,
        logOut,
        updateUser,
        sessionExpired,
        clearSession,
        checking,
        isAuthenticated: !!token
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => useContext(Ctx)
