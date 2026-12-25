import { useCallback, useEffect, useRef, useState } from 'react'
import CameraScreen from './components/CameraScreen.jsx'
import FilterSheet from './components/FilterSheet.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import SettingsSheet from './components/SettingsSheet.jsx'
import { useBackGuard } from './hooks/useBackGuard.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { usePrefs } from './hooks/usePrefs.js'

export default function App() {
  const [result, setResult] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const install = useInstallPrompt()
  const [prefs, updatePrefs] = usePrefs()

  const showToast = useCallback((message) => {
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2800)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(toastTimer.current)
    },
    [],
  )

  const handleFinish = useCallback(
    (message) => {
      setResult(null)
      if (message) showToast(message)
    },
    [showToast],
  )

  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const openFilters = useCallback(() => setFilterOpen(true), [])
  const closeFilters = useCallback(() => setFilterOpen(false), [])

  // Android back closes an open sheet or discards the result before leaving the app.
  useBackGuard(settingsOpen || filterOpen || Boolean(result), () => {
    if (settingsOpen) closeSettings()
    else if (filterOpen) closeFilters()
    else handleFinish()
  })

  return (
    <div className="relative h-dvh overflow-hidden">
      {result ? (
        <ResultScreen key={result.url} result={result} onFinish={handleFinish} />
      ) : (
        <CameraScreen
          onCapture={setResult}
          onOpenSettings={openSettings}
          onOpenFilters={openFilters}
          prefs={prefs}
          onUpdatePrefs={updatePrefs}
        />
      )}

      <SettingsSheet
        open={settingsOpen}
        onClose={closeSettings}
        install={install}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
      />

      <FilterSheet
        open={filterOpen}
        onClose={closeFilters}
        filterId={prefs.filterId}
        onChange={(filterId) => updatePrefs({ filterId })}
      />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(4.25rem,calc(env(safe-area-inset-top)+3.5rem))] z-[60] flex justify-center px-4">
          <div
            role="status"
            aria-live="polite"
            className="animate-toast-in max-w-[min(100%,24rem)] rounded-2xl bg-ink px-4 py-2.5 text-center text-[13px] leading-snug font-medium text-paper shadow-lg"
          >
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
