import { useCallback, useSyncExternalStore } from 'react'

export function useMedia(query) {
  const subscribe = useCallback(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches)
}
