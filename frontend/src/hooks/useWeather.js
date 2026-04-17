import { useState, useEffect, useCallback } from 'react'

const REFRESH_INTERVAL = 10 * 60 * 1000 // 10 minutes

export function useWeather(city = 'Mumbai') {
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchWeather = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setWeather(data)
    } catch (err) {
      setError(err.message)
      console.error('Weather fetch failed:', err)
    } finally {
      setLoading(false)
    }
  }, [city])

  useEffect(() => {
    fetchWeather()
    const interval = setInterval(fetchWeather, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [fetchWeather])

  return { weather, loading, error, refetch: fetchWeather }
}
