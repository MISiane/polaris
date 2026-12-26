import { useEffect } from 'react'

// Best-effort screen wake lock while `active` and the page is visible.
export function useWakeLock(active = true) {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.wakeLock?.request)

  useEffect(() => {
    if (!active || !supported) return undefined
    let cancelled = false
    let sentinel = null

    async function acquire() {
      if (cancelled || sentinel || document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) {
          next.release().catch(() => {})
          return
        }
        sentinel = next
        next.addEventListener?.('release', () => {
          if (sentinel === next) sentinel = null
        })
      } catch {
        // Denied (battery saver, permissions); the camera still works.
      }
    }

    function onVisibility() {
      if (document.visibilityState === 'visible') acquire()
    }

    acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      const current = sentinel
      sentinel = null
      current?.release?.().catch(() => {})
    }
  }, [active, supported])

  return supported
}
