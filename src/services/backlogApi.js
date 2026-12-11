import { apiRequest } from './api'

const qs = (params = {}) => {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  )
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : ''
}

export const getSprints      = (params = {}) => apiRequest(`/backlog/sprints${qs(params)}`)
export const createSprint    = (data)        => apiRequest('/backlog/sprints', { method: 'POST', body: JSON.stringify(data) })
export const updateSprint    = (id, data)    => apiRequest(`/backlog/sprints/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteSprint    = (id)          => apiRequest(`/backlog/sprints/${id}`, { method: 'DELETE' })

export const getBacklogItems   = (params = {}) => apiRequest(`/backlog/items${qs(params)}`)
export const createBacklogItem = (data)         => apiRequest('/backlog/items', { method: 'POST', body: JSON.stringify(data) })
export const updateBacklogItem = (id, data)     => apiRequest(`/backlog/items/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const moveItemToSprint  = (id, sprintId) => apiRequest(`/backlog/items/${id}/move`, { method: 'PATCH', body: JSON.stringify({ sprint_id: sprintId }) })
export const deleteBacklogItem = (id)           => apiRequest(`/backlog/items/${id}`, { method: 'DELETE' })

export const getCalendarEvents = (year, month) => apiRequest(`/backlog/calendar?year=${year}&month=${month}`)
