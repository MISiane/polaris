import { useCallback, useState } from 'react'
import { loadPrefs, savePrefs } from '../utils/prefs.js'

export function usePrefs() {
  const [prefs, setPrefs] = useState(loadPrefs)

  const updatePrefs = useCallback((patch) => {
    setPrefs((current) => {
      const next = { ...current, ...patch }
      savePrefs(next)
      return next
    })
  }, [])

  return [prefs, updatePrefs]
}
