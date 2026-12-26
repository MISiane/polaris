import { useEffect, useState } from 'react'
import { formatFilmDate, msUntilNextMidnight } from '../utils/date.js'

// Today's film date, rolled over at local midnight and when the tab becomes visible again.
export function useToday() {
  const [today, setToday] = useState(() => formatFilmDate(new Date()))

  useEffect(() => {
    let timer
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setToday(formatFilmDate(new Date()))
        schedule()
      }, msUntilNextMidnight() + 1000)
    }
    const refresh = () => {
      if (document.visibilityState === 'hidden') return
      setToday(formatFilmDate(new Date()))
      schedule()
    }
    schedule()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
