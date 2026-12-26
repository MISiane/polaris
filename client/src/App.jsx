import { useCallback, useEffect, useRef, useState } from 'react'
import CameraScreen from './components/CameraScreen.jsx'
import FilterSheet from './components/FilterSheet.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import SettingsSheet from './components/SettingsSheet.jsx'
import { useBackGuard } from './hooks/useBackGuard.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { usePrefs } from './hooks/usePrefs.js'
import { developPhoto } from './utils/compose.js'
import { FILTERS } from './utils/presets.js'

export default function App() {
  const [result, setResult] = useState(null)
  const [editing, setEditing] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const editRun = useRef(0)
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

  const handleCapture = useCallback((captured) => {
    editRun.current += 1
    setEditing(false)
    setResult(captured)
  }, [])

  const handleFinish = useCallback(
    (message) => {
      editRun.current += 1
      setEditing(false)
      setResult(null)
      if (message) showToast(message)
    },
    [showToast],
  )

  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const openFilters = useCallback(() => setFilterOpen(true), [])
  const closeFilters = useCallback(() => setFilterOpen(false), [])

  // Picking a look re-renders the finished photo from its ungraded shots; the latest pick wins.
  const handleFilterChange = useCallback(
    async (nextFilterId) => {
      updatePrefs({ filterId: nextFilterId })
      if (!result) return
      const run = ++editRun.current
      if (result.filterId === nextFilterId) {
        setEditing(false)
        return
      }
      setEditing(true)
      try {
        const filter = FILTERS.find((item) => item.id === nextFilterId) ?? FILTERS[0]
        const { canvas, blob } = await developPhoto({
          raws: result.raws,
          dates: result.dates,
          filter,
          stamp: result.stamp,
          layoutId: result.layoutId,
        })
        if (editRun.current !== run) return
        const url = URL.createObjectURL(blob)
        setResult((current) =>
          current
            ? {
                ...current,
                blob,
                url,
                width: canvas.width,
                height: canvas.height,
                filterId: filter.id,
              }
            : current,
        )
      } catch (err) {
        console.error(err)
      } finally {
        if (editRun.current === run) setEditing(false)
      }
    },
    [result, updatePrefs],
  )

  // Android back closes an open sheet or discards the result before leaving the app.
  // Returning true keeps the guard armed for the screen underneath the sheet.
  useBackGuard(settingsOpen || filterOpen || Boolean(result), () => {
    if (settingsOpen) {
      closeSettings()
      return Boolean(result)
    }
    if (filterOpen) {
      closeFilters()
      return Boolean(result)
    }
    handleFinish()
    return false
  })

  return (
    <div className="relative h-dvh overflow-hidden">
      {result ? (
        <ResultScreen
          result={result}
          onFinish={handleFinish}
          onOpenFilters={openFilters}
          filterId={prefs.filterId}
          busy={editing}
        />
      ) : (
        <CameraScreen
          onCapture={handleCapture}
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
        onChange={handleFilterChange}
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
