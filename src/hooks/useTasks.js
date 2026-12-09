import { useState, useEffect, useCallback } from 'react'
import { getTasks } from '../services/api'

export function useTasks(params = {}) {
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  // Evita que el callback quede atado a los params del primer render.
  const paramsKey = JSON.stringify(params)

  const refresh = useCallback(async () => {
    setLoading(true); setError(null)
    try { setTasks(await getTasks(JSON.parse(paramsKey)) || []) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [paramsKey])

  useEffect(() => { refresh() }, [refresh])
  return { tasks, loading, error, refresh }
}
