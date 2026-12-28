import { useCallback, useEffect, useRef, useState } from 'react'
import CameraScreen from './components/CameraScreen.jsx'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import FilterSheet from './components/FilterSheet.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import SettingsSheet from './components/SettingsSheet.jsx'
import ThemeSheet from './components/ThemeSheet.jsx'
import { useBackGuard } from './hooks/useBackGuard.js'
import { useFullscreen } from './hooks/useFullscreen.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { usePrefs } from './hooks/usePrefs.js'
import { useWakeLock } from './hooks/useWakeLock.js'
import { backOutcome } from './utils/backAction.js'
import { developPhoto } from './utils/compose.js'
import { FILTERS } from './utils/presets.js'

const TITLE_DEBOUNCE_MS = 160

export default function App() {
  const [result, setResult] = useState(null)
  const [editing, setEditing] = useState(false)
  const [retake, setRetake] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const editRun = useRef(0)
  const editTimer = useRef(null)
  const resultRef = useRef(null)
  const lastUrl = useRef(null)
  const install = useInstallPrompt()
  const wakeLockSupported = useWakeLock()
  const fullscreen = useFullscreen()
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

  // The result's blob URL lives here, not in ResultScreen, so it survives a retake trip through the camera.
  useEffect(() => {
    if (lastUrl.current && lastUrl.current !== result?.url) URL.revokeObjectURL(lastUrl.current)
    lastUrl.current = result?.url ?? null
  }, [result?.url])

  useEffect(() => () => {
    if (lastUrl.current) URL.revokeObjectURL(lastUrl.current)
  }, [])

  // `result` carries the chosen look/theme/title/font; the ref lets async edits merge into the latest state.
  const putResult = useCallback((next) => {
    resultRef.current = next
    setResult(next)
  }, [])

  const handleCapture = useCallback(
    (captured) => {
      editRun.current += 1
      clearTimeout(editTimer.current)
      setEditing(false)
      setRetake(null)
      putResult(captured)
    },
    [putResult],
  )

  const handleDiscard = useCallback(
    (message) => {
      editRun.current += 1
      clearTimeout(editTimer.current)
      setEditing(false)
      setRetake(null)
      setConfirmDiscardOpen(false)
      setSettingsOpen(false)
      setFilterOpen(false)
      setThemeOpen(false)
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
  // Starting a retake also invalidates any previous retake's pending development.
  const startRetake = useCallback((index) => {
    editRun.current += 1
    setRetake(index)
  }, [])
  // Leaving retake also invalidates an in-flight handleRetake so a late shot can't replace the result.
  const cancelRetake = useCallback(() => {
    editRun.current += 1
    setEditing(false)
    setRetake(null)
  }, [])
  const requestDiscard = useCallback(() => setConfirmDiscardOpen(true), [])
  const cancelDiscard = useCallback(() => setConfirmDiscardOpen(false), [])
  const confirmDiscard = useCallback(() => handleDiscard(), [handleDiscard])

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
          filterStrength: spec.filterStrength ?? 1,
          stamp: spec.stamp,
          layoutId: spec.layoutId,
          themeId: spec.themeId,
          title: spec.title,
          titleFont: spec.titleFont,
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
  // Re-renders wait for a short pause so dragging the strength slider stays smooth.
  const handleStrengthChange = useCallback(
    (filterStrength) => applyEdit({ filterStrength }, { remember: true, delay: 120 }),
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
  const handleFontChange = useCallback(
    (titleFont) => applyEdit({ titleFont }),
    [applyEdit],
  )
  const handleStampChange = useCallback(
    (stamp) => applyEdit({ stamp }, { remember: true }),
    [applyEdit],
  )

  // Swaps one freshly shot frame into the result, then re-renders with all current edits kept.
  const handleRetake = useCallback(
    async (raw, date) => {
      const current = resultRef.current
      if (!current || retake == null) return
      const raws = current.raws.map((item, i) => (i === retake ? raw : item))
      const dates = current.dates.map((item, i) => (i === retake ? date : item))
      const run = ++editRun.current
      setEditing(true)
      try {
        const filter = FILTERS.find((item) => item.id === current.filterId) ?? FILTERS[0]
        const { canvas, blob } = await developPhoto({
          raws,
          dates,
          filter,
          filterStrength: current.filterStrength ?? 1,
          stamp: current.stamp,
          layoutId: current.layoutId,
          themeId: current.themeId,
          title: current.title,
          titleFont: current.titleFont,
        })
        if (editRun.current !== run) return
        const latest = resultRef.current
        if (!latest) return
        const url = URL.createObjectURL(blob)
        putResult({ ...latest, raws, dates, blob, url, width: canvas.width, height: canvas.height })
        setRetake(null)
      } catch (err) {
        console.error(err)
      } finally {
        if (editRun.current === run) setEditing(false)
      }
    },
    [putResult, retake],
  )

  // Android back closes the topmost sheet, dialog or retake, then asks before discarding the result.
  useBackGuard(
    settingsOpen || filterOpen || themeOpen || confirmDiscardOpen || retake != null || Boolean(result),
    () => {
      const { action, staysGuarded } = backOutcome({
        confirmDiscardOpen,
        settingsOpen,
        filterOpen,
        themeOpen,
        retake,
        hasResult: Boolean(result),
      })
      switch (action) {
        case 'cancel-discard':
          cancelDiscard()
          break
        case 'close-settings':
          closeSettings()
          break
        case 'close-filters':
          closeFilters()
          break
        case 'close-theme':
          closeTheme()
          break
        case 'cancel-retake':
          cancelRetake()
          break
        case 'request-discard':
          requestDiscard()
          break
        default:
          handleDiscard()
      }
      return staysGuarded
    },
  )

  const retakeInfo =
    retake != null && result
      ? { index: retake, total: result.raws.length, layoutId: result.layoutId, stamp: result.stamp }
      : null

  // On the Result screen the sheets dock in flow beside the photo; on the camera they overlay it.
  const onResult = Boolean(result) && !retakeInfo
  const sheetOpen = onResult && (filterOpen || themeOpen)
  const filterSheetProps = {
    onClose: closeFilters,
    filterId: result ? result.filterId : prefs.filterId,
    filterStrength: result ? (result.filterStrength ?? 1) : prefs.filterStrength,
    onChange: handleFilterChange,
    onStrengthChange: handleStrengthChange,
  }
  const themeSheetProps = {
    onClose: closeTheme,
    themeId: result?.themeId ?? prefs.themeId,
    title: result?.title ?? '',
    fontId: result?.titleFont ?? null,
    stamp: result?.stamp ?? prefs.stamp,
    onThemeChange: handleThemeChange,
    onTitleChange: handleTitleChange,
    onFontChange: handleFontChange,
    onStampChange: handleStampChange,
  }

  return (
    <div className="relative h-dvh overflow-hidden">
      {onResult ? (
        <div className="flex h-full flex-col wide:flex-row">
          <div className="min-h-0 flex-1">
            <ResultScreen
              result={result}
              onRequestDiscard={requestDiscard}
              onNotify={showToast}
              onOpenFilters={openFilters}
              onOpenTheme={openTheme}
              onRetake={startRetake}
              busy={editing}
              controlsHidden={sheetOpen}
            />
          </div>
          <FilterSheet {...filterSheetProps} open={filterOpen} docked />
          <ThemeSheet {...themeSheetProps} open={themeOpen} docked />
        </div>
      ) : (
        <CameraScreen
          onCapture={handleCapture}
          onOpenSettings={openSettings}
          onOpenFilters={openFilters}
          prefs={prefs}
          onUpdatePrefs={updatePrefs}
          retake={retakeInfo}
          onRetake={handleRetake}
          onCancelRetake={cancelRetake}
        />
      )}

      <SettingsSheet
        open={settingsOpen}
        onClose={closeSettings}
        install={install}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        fullscreen={fullscreen}
        keepAwake={wakeLockSupported}
      />

      {!onResult && (
        <>
          <FilterSheet {...filterSheetProps} open={filterOpen} />
          <ThemeSheet {...themeSheetProps} open={themeOpen} />
        </>
      )}

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard this photo?"
        message="The photo and any unsaved edits will be gone. Polaris doesn't keep photos."
        confirmLabel="Discard"
        cancelLabel="Keep"
        onConfirm={confirmDiscard}
        onCancel={cancelDiscard}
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
