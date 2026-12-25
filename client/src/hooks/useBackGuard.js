import { useEffect, useRef } from 'react'

// While `active`, holds one history entry so Android's back button calls onBack
// instead of leaving the app. Closing from the UI drops that entry again.
export function useBackGuard(active, onBack) {
  const stateRef = useRef({ closing: false, onBack: null })
  const wasActiveRef = useRef(false)

  useEffect(() => {
    stateRef.current.onBack = onBack
  })

  // Kept for the app's lifetime so it also sees the popstate from our own history.back().
  useEffect(() => {
    const onPop = () => {
      if (stateRef.current.closing) {
        stateRef.current.closing = false
        return
      }
      stateRef.current.onBack?.()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (active) {
      wasActiveRef.current = true
      if (!history.state?.polarisGuard) history.pushState({ polarisGuard: true }, '')
      return
    }
    if (!wasActiveRef.current) return
    wasActiveRef.current = false
    if (history.state?.polarisGuard) {
      stateRef.current.closing = true
      history.back()
    }
  }, [active])
}
