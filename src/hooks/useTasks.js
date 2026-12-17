import { useState, useEffect, useCallback, useRef } from 'react'
import { getTasks } from '../services/api'

export function useTasks(params = {}) {
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const controllerRef         = useRef(null)

  // Evita que el callback quede atado a los params del primer render.
  const paramsKey = JSON.stringify(params)

  const refresh = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setLoading(true)
    setError(null)
    try {
      const result = await getTasks(JSON.parse(paramsKey), { signal: controller.signal })
      setTasks(result || [])
    } catch (e) {
      if (e.name === 'AbortError') return
      setError(e.message)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [paramsKey])

  useEffect(() => {
    refresh()
    return () => controllerRef.current?.abort()
  }, [refresh])

  return { tasks, loading, error, refresh }
}
