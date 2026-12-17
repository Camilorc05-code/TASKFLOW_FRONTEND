import { useState, useEffect, useCallback, useRef } from 'react'
import { getTeams } from '../services/api'

export function useTeams() {
  const [teams, setTeams]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const controllerRef         = useRef(null)

  const refresh = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setLoading(true)
    setError(null)
    try {
      const result = await getTeams({ signal: controller.signal })
      setTeams(result || [])
    } catch (e) {
      if (e.name === 'AbortError') return
      setError(e.message)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    return () => controllerRef.current?.abort()
  }, [refresh])

  return { teams, loading, error, refresh }
}
