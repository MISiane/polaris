import { useCallback, useEffect, useRef, useState } from 'react'
import CameraScreen from './components/CameraScreen.jsx'
import FilterSheet from './components/FilterSheet.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import SettingsSheet from './components/SettingsSheet.jsx'
import ThemeSheet from './components/ThemeSheet.jsx'
import { useBackGuard } from './hooks/useBackGuard.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { usePrefs } from './hooks/usePrefs.js'
import { developPhoto } from './utils/compose.js'
import { FILTERS } from './utils/presets.js'

const TITLE_DEBOUNCE_MS = 160

export default function App() {
  const [result, setResult] = useState(null)
  const [editing, setEditing] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const editRun = useRef(0)
  const editTimer = useRef(null)
  const resultRef = useRef(null)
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
      clearTimeout(editTimer.current)
    },
    [],
  )

  // `result` carries the chosen look/theme/title; the ref lets async edits merge into the latest state.
  const putResult = useCallback((next) => {
    resultRef.current = next
    setResult(next)
  }, [])

  const handleCapture = useCallback(
    (captured) => {
      editRun.current += 1
      clearTimeout(editTimer.current)
      setEditing(false)
      putResult(captured)
    },
    [putResult],
  )

  const handleFinish = useCallback(
    (message) => {
      editRun.current += 1
      clearTimeout(editTimer.current)
      setEditing(false)
      putResult(null)
      if (message) showToast(message)
    },
    [putResult, showToast],
  )

  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const openFilters = useCallback(() => setFilterOpen(true), [])
  const closeFilters = useCallback(() => setFilterOpen(false), [])
  const openTheme = useCallback(() => setThemeOpen(true), [])
  const closeTheme = useCallback(() => setThemeOpen(false), [])

  // Re-renders the finished photo from its ungraded shots; the latest edit wins.
  const developResult = useCallback(
    async (spec) => {
      const run = ++editRun.current
      setEditing(true)
      try {
        const filter = FILTERS.find((item) => item.id === spec.filterId) ?? FILTERS[0]
        const { canvas, blob } = await developPhoto({
          raws: spec.raws,
          dates: spec.dates,
          filter,
          stamp: spec.stamp,
          layoutId: spec.layoutId,
          themeId: spec.themeId,
          title: spec.title,
        })
        if (editRun.current !== run) return
        const current = resultRef.current
        if (!current) return
        const url = URL.createObjectURL(blob)
        putResult({ ...current, blob, url, width: canvas.width, height: canvas.height })
      } catch (err) {
        console.error(err)
      } finally {
        if (editRun.current === run) setEditing(false)
      }
    },
    [putResult],
  )

  // Typing a title waits for a short pause; the photo counts as busy meanwhile so actions never use a stale image.
  const scheduleDevelop = useCallback(
    (delay = 0) => {
      clearTimeout(editTimer.current)
      const start = () => {
        editTimer.current = null
        if (resultRef.current) developResult(resultRef.current)
      }
      if (delay > 0) {
        // Invalidate any in-flight render too, so an older title can never land or clear `busy` early.
        editRun.current += 1
        setEditing(true)
        editTimer.current = setTimeout(start, delay)
      } else {
        start()
      }
    },
    [developResult],
  )

  const applyEdit = useCallback(
    (patch, { remember = false, delay = 0 } = {}) => {
      if (remember) updatePrefs(patch)
      const current = resultRef.current
      if (!current) return
      if (Object.keys(patch).every((key) => current[key] === patch[key])) return
      putResult({ ...current, ...patch })
      scheduleDevelop(delay)
    },
    [putResult, scheduleDevelop, updatePrefs],
  )

  const handleFilterChange = useCallback(
    (filterId) => applyEdit({ filterId }, { remember: true }),
    [applyEdit],
  )
  const handleThemeChange = useCallback(
    (themeId) => applyEdit({ themeId }, { remember: true }),
    [applyEdit],
  )
  const handleTitleChange = useCallback(
    (title) => applyEdit({ title }, { delay: TITLE_DEBOUNCE_MS }),
    [applyEdit],
  )

  // Android back closes an open sheet or discards the result before leaving the app.
  // Returning true keeps the guard armed for the screen underneath the sheet.
  useBackGuard(settingsOpen || filterOpen || themeOpen || Boolean(result), () => {
    if (settingsOpen) {
      closeSettings()
      return Boolean(result)
    }
    if (filterOpen) {
      closeFilters()
      return Boolean(result)
    }
    if (themeOpen) {
      closeTheme()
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
          onOpenTheme={openTheme}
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
        filterId={result ? result.filterId : prefs.filterId}
        onChange={handleFilterChange}
      />

      <ThemeSheet
        open={themeOpen}
        onClose={closeTheme}
        themeId={result?.themeId ?? prefs.themeId}
        title={result?.title ?? ''}
        onThemeChange={handleThemeChange}
        onTitleChange={handleTitleChange}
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
