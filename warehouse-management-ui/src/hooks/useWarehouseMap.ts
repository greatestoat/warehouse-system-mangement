import { useCallback, useEffect, useState } from 'react'

import { warehouseApi } from '../services/api'
import type { WarehouseMapData } from '../types'
import { getApiErrorMessage } from '../utils/errors'

const POLL_MS = 5000

export function useWarehouseMap() {
  const [data, setData] = useState<WarehouseMapData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const response = await warehouseApi.getMap()
      setData(response.data)
      setError(null)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load warehouse map.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => {
      void refresh(true)
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [refresh])

  return { data, error, loading, refresh }
}
