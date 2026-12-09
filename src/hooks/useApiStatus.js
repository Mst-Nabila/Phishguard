import { useCallback, useEffect, useState } from 'react'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const TIMEOUT_MS = 5000

// Checks the real GET /api/health endpoint. Status is one of:
// 'checking' | 'online' | 'offline'. Nothing here is hardcoded.
export function useApiStatus() {
  const [state, setState] = useState({ status: 'checking', providers: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

    fetch(`${API_BASE}/api/health`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Health check failed')
        return response.json()
      })
      .then((json) => {
        if (json?.status !== 'ok') throw new Error('Unexpected health response')
        if (active) setState({ status: 'online', providers: json.providers || null })
      })
      .catch(() => {
        if (active) setState({ status: 'offline', providers: null })
      })
      .finally(() => clearTimeout(timer))

    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [attempt])

  const recheck = useCallback(() => {
    setState({ status: 'checking', providers: null })
    setAttempt((count) => count + 1)
  }, [])

  return { ...state, recheck }
}
