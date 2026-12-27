import { apiFetch } from './config'
import { storage } from './storage'

const getToken = () => storage.get('taskflow_token')

/** Convierte los errores de FastAPI (string, array 422 u objeto) en texto. */
export function formatApiError(data, status) {
  const detail = data?.detail

  if (typeof detail === 'string' && detail.trim()) return detail

  if (Array.isArray(detail)) {
    const messages = detail
      .map(item => {
        const field = Array.isArray(item?.loc) ? item.loc.filter(p => p !== 'body').join('.') : ''
        const msg = item?.msg || item?.message
        if (!msg) return null
        return field ? `${field}: ${msg}` : msg
      })
      .filter(Boolean)
    if (messages.length) return messages.join(' · ')
  }

  if (detail && typeof detail === 'object') {
    return detail.message || detail.error || JSON.stringify(detail)
  }

  if (status === 429) return 'Demasiados intentos. Esperá un momento y volvé a probar.'
  if (status === 503) return 'El servidor está sin base de datos. Probá de nuevo en unos minutos.'
  if (status >= 500) return 'Error del servidor. Probá de nuevo en unos minutos.'
  return `Error ${status}`
}

/** Petición autenticada con manejo uniforme de errores. */
export async function apiRequest(endpoint, options = {}) {
  const token = getToken()
  const headers = {
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await apiFetch(endpoint, { ...options, headers })
  if (res.status === 204) return null

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(formatApiError(data, res.status))
    error.status = res.status
    error.data = data
    throw error
  }
  return data
}

const buildQuery = (params = {}) => {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  )
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : ''
}

// Auth
export const login = async (email, password) => {
  const res = await apiFetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(formatApiError(data, res.status))
  return data
}

export const register = (data) => apiRequest('/register', { method: 'POST', body: JSON.stringify(data) })
export const changePassword = (data) => apiRequest('/change-password', { method: 'POST', body: JSON.stringify(data) })
export const updateProfile = (data) => apiRequest('/users/me', { method: 'PUT', body: JSON.stringify(data) })
export const requestPasswordReset = (email) => apiRequest('/reset-password/request', { method: 'POST', body: JSON.stringify({ email: email.trim() }) })
export const confirmPasswordReset = (token, new_password) => apiRequest('/reset-password/confirm', { method: 'POST', body: JSON.stringify({ token, new_password }) })
export const getProfile = () => apiRequest('/profile')

// Tasks
export const getTasks = (params = {}, options = {}) => apiRequest(`/tasks/${buildQuery(params)}`, options)
export const createTask = (data) => apiRequest('/tasks/', { method: 'POST', body: JSON.stringify(data) })
export const updateTask = (id, data) => apiRequest(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteTask = (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' })

// Teams
export const getTeams = (options = {}) => apiRequest('/teams/', options)
export const createTeam = (data) => apiRequest('/teams/', { method: 'POST', body: JSON.stringify(data) })
export const deleteTeam = (id) => apiRequest(`/teams/${id}`, { method: 'DELETE' })
export const getTeamMembers = (id) => apiRequest(`/teams/${id}/members`)
export const inviteMember = (teamId, email) => apiRequest(`/teams/${teamId}/invite`, { method: 'POST', body: JSON.stringify({ email: email.trim() }) })
export const acceptInvite = (token) => apiRequest(`/teams/invites/accept?token=${encodeURIComponent(token)}`, { method: 'POST' })
export const getInvitePreview = (token) => apiRequest(`/teams/invites/preview?token=${encodeURIComponent(token)}`)
export const acceptInviteRegistration = (data) => apiRequest('/teams/invites/accept-registration', { method: 'POST', body: JSON.stringify(data) })
export const removeMember = (teamId, userId) => apiRequest(`/teams/${teamId}/members/${userId}`, { method: 'DELETE' })
export const getTeamInvites = (teamId) => apiRequest(`/teams/${teamId}/invites`)
export const cancelTeamInvite = (teamId, inviteId) => apiRequest(`/teams/${teamId}/invites/${inviteId}`, { method: 'DELETE' })

// Team Projects
export const getTeamProjects = (teamId) => apiRequest(`/teams/${teamId}/projects`)
export const createTeamProject = (teamId, data) => apiRequest(`/teams/${teamId}/projects`, { method: 'POST', body: JSON.stringify({ ...data, team_id: teamId }) })
