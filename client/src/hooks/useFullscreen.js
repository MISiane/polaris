import { useCallback, useEffect, useState } from 'react'

// Fullscreen toggle whose state follows the browser; entering needs a user gesture.
export function useFullscreen() {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement))
  const [supported] = useState(() => Boolean(document.fullscreenEnabled))

  useEffect(() => {
    const onChange = () => setActive(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggle = useCallback(async (next) => {
    try {
      if (next) {
        if (!document.fullscreenElement && document.fullscreenEnabled) {
          await document.documentElement.requestFullscreen()
        }
      } else if (document.fullscreenElement) {
        await document.exitFullscreen()
      }
    } catch {
      // Denied or unavailable; the fullscreenchange listener keeps the switch honest.
    }
  }, [])

  return { supported, active, toggle }
}
