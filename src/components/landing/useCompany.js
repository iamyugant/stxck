import { useEffect, useState } from 'react'
import { api } from '../../lib/api.js'

// undefined while loading, null if the figures could not be fetched.
export function useCompany(symbol) {
  const [byName, setByName] = useState({})
  useEffect(() => {
    let alive = true
    api
      .company(symbol)
      .then((c) => alive && setByName((m) => ({ ...m, [symbol]: c })))
      .catch(() => alive && setByName((m) => ({ ...m, [symbol]: m[symbol] ?? null })))
    return () => {
      alive = false
    }
  }, [symbol])
  return byName[symbol]
}
