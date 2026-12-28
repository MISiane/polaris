import { useEffect, useRef, useState } from 'react'
import Header from './Header.jsx'
import DateStamp from './DateStamp.jsx'
import FilterLayers from './FilterLayers.jsx'
import FilterSwatch from './FilterSwatch.jsx'
import {
  AlertIcon,
  FlipIcon,
  LayoutGlyph,
  MirrorIcon,
  SettingsIcon,
  TorchIcon,
} from './Icons.jsx'
import { useCamera } from '../hooks/useCamera.js'
import { useToday } from '../hooks/useToday.js'
import { FILTERS, gradeAt } from '../utils/presets.js'
import { LAYOUTS, ZOOMS, getLayoutSpec } from '../utils/layouts.js'
import { captureRaw, developPhoto } from '../utils/compose.js'
import { playShutter, playTick } from '../utils/feedback.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const COUNT_MS = 1000
const FLASH_MS = 200
const POSE_GAP_MS = 1600
const DEVELOP_MS = 450

export default function CameraScreen({
  onCapture,
  onOpenSettings,
  onOpenFilters,
  prefs,
  onUpdatePrefs,
  retake = null,
  onRetake,
  onCancelRetake,
}) {
  const {
    videoRef,
    mirror,
    toggleMirror,
    flip,
    ready,
    error,
    retry,
    torchAvailable,
    torchOn,
    toggleTorch,
  } = useCamera()

  const { filterId, filterStrength, grid, timer } = prefs
  // While retaking one photo, the layout and date stamp stay locked to the result being edited.
  const layoutId = retake?.layoutId ?? prefs.layoutId
  const stamp = retake?.stamp ?? prefs.stamp
  const [zoom, setZoom] = useState(1)
  const [busy, setBusy] = useState(false)
  const [countdown, setCountdown] = useState(null)
  const [poseCue, setPoseCue] = useState(null)
  const [shotIndex, setShotIndex] = useState(0)
  const [flash, setFlash] = useState(false)
  const [developing, setDeveloping] = useState(false)
  const today = useToday()
  const runIdRef = useRef(0)

  useEffect(
    () => () => {
      runIdRef.current += 1
    },
    [],
  )

  const layout = LAYOUTS.find((item) => item.id === layoutId) ?? LAYOUTS[0]
  const spec = getLayoutSpec(layoutId)
  const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0]
  const canShoot = ready && !busy

  // Zoom framing belongs to the current camera; switching or retrying starts back at 1×.
  function handleFlip() {
    setZoom(1)
    flip()
  }

  function handleRetry() {
    setZoom(1)
    retry()
  }

  function stopSession() {
    runIdRef.current += 1
    setBusy(false)
    setCountdown(null)
    setPoseCue(null)
    setShotIndex(0)
    setFlash(false)
    setDeveloping(false)
  }

  async function handleShutter() {
    if (!ready || busy) return
    const video = videoRef.current
    if (!video) return

    const runId = ++runIdRef.current
    const raws = []
    const dates = []
    const shotCount = retake ? 1 : spec.shots
    setBusy(true)
    setShotIndex(retake ? retake.index + 1 : 1)

    try {
      for (let i = 0; i < shotCount; i += 1) {
        setShotIndex(retake ? retake.index + 1 : i + 1)
        for (let n = timer; n >= 1; n -= 1) {
          if (runIdRef.current !== runId) return
          setCountdown(n)
          playTick(n, prefs)
          await wait(COUNT_MS)
        }
        if (runIdRef.current !== runId) return

        setCountdown(null)
        setFlash(true)
        playShutter(prefs)
        raws.push(captureRaw(video, { mirror, zoom, width: spec.shotW, height: spec.shotH }))
        dates.push(new Date())
        await wait(FLASH_MS)
        if (runIdRef.current !== runId) return
        setFlash(false)

        if (i < shotCount - 1) {
          // A visible beat between frames so the roll never fires as a surprise burst.
          setPoseCue({ next: i + 2, total: shotCount })
          await wait(POSE_GAP_MS)
          if (runIdRef.current !== runId) return
          setPoseCue(null)
        }
      }

      if (retake) {
        // App swaps the shot into the result and closes this screen on success; on failure stay for another try.
        setDeveloping(true)
        await onRetake(raws[0], dates[0])
        if (runIdRef.current !== runId) return
        stopSession()
        return
      }

      setDeveloping(true)
      const [{ canvas, blob }] = await Promise.all([
        developPhoto({ raws, dates, filter, filterStrength, stamp, layoutId, themeId: prefs.themeId }),
        wait(DEVELOP_MS),
      ])
      if (runIdRef.current !== runId) return
      runIdRef.current += 1
      onCapture({
        blob,
        url: URL.createObjectURL(blob),
        width: canvas.width,
        height: canvas.height,
        layoutId,
        filterId: filter.id,
        filterStrength,
        themeId: prefs.themeId,
        title: '',
        titleFont: null,
        stamp,
        raws,
        dates,
      })
    } catch (err) {
      console.error(err)
      stopSession()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <Header
        right={
          retake ? (
            <button
              type="button"
              onClick={onCancelRetake}
              aria-label="Cancel retake"
              className="min-h-11 rounded-full border border-line bg-card px-5 text-[14px] font-semibold text-ink transition active:scale-95"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSettings}
              disabled={busy}
              aria-label="Open settings"
              className="grid h-11 w-11 place-items-center rounded-full text-ink transition active:scale-95 disabled:opacity-40"
            >
              <SettingsIcon className="h-[22px] w-[22px]" />
            </button>
          )
        }
      />

      <main className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:grid wide:max-w-[920px] wide:grid-cols-[minmax(0,1fr)_300px] wide:items-center wide:gap-6 wide:px-6">
        <section className="flex min-h-0 flex-1 items-center justify-center wide:h-full">
          {/* The viewfinder takes the layout's shot aspect so framing matches what gets captured. */}
          <div
            style={{
              aspectRatio: `${spec.shotW} / ${spec.shotH}`,
              '--shot-aspect': spec.shotW / spec.shotH,
            }}
            className="relative w-[min(100%,calc((100dvh_-_278px)*var(--shot-aspect)))] max-w-[520px] overflow-hidden rounded-[26px] bg-[#12110f] shadow-[0_18px_40px_-18px_rgba(27,25,22,0.45)] [container-type:inline-size] wide:w-[min(100%,calc((100dvh_-_84px)*var(--shot-aspect)))]"
          >
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                filter: gradeAt(filter.grade, filterStrength),
                transform: `scale(${mirror ? -zoom : zoom}, ${zoom})`,
                transition: 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)',
              }}
              playsInline
              muted
              autoPlay
              aria-label="Camera preview"
            />

            {ready && !error && (
              <FilterLayers layers={filter.layers} strength={filterStrength} />
            )}

            {grid && ready && !error && (
              <div
                aria-hidden="true"
                data-grid="3x3"
                className="pointer-events-none absolute inset-0"
              >
                {[1, 2].map((i) => (
                  <span
                    key={i}
                    className="absolute top-0 bottom-0 w-px -translate-x-1/2 bg-white/50 shadow-[0_0_1px_rgba(0,0,0,0.45)]"
                    style={{ left: `${(i / 3) * 100}%` }}
                  />
                ))}
                {[1, 2].map((i) => (
                  <span
                    key={`h${i}`}
                    className="absolute right-0 left-0 h-px -translate-y-1/2 bg-white/50 shadow-[0_0_1px_rgba(0,0,0,0.45)]"
                    style={{ top: `${(i / 3) * 100}%` }}
                  />
                ))}
              </div>
            )}

            {!ready && !error && (
              <div className="absolute inset-0 grid place-items-center bg-[#12110f] text-paper/80">
                <div className="flex flex-col items-center gap-3">
                  <span className="h-6 w-6 animate-spin rounded-full border-2 border-paper/25 border-t-paper" />
                  <span className="text-[13px]">Starting camera…</span>
                </div>
              </div>
            )}

            {error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#12110f] px-7 text-center text-paper">
                <AlertIcon className="h-7 w-7 text-paper/80" />
                <p className="text-[14px] leading-relaxed text-paper/85">{error}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-1 min-h-11 rounded-full border border-paper/30 px-5 text-[14px] font-semibold transition active:scale-95"
                >
                  Try again
                </button>
              </div>
            )}

            {ready && !error && (
              <div className="absolute top-3 right-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ stamp: !stamp })}
                  aria-label="Toggle date stamp"
                  aria-pressed={stamp}
                  disabled={Boolean(retake)}
                  className={`grid h-11 w-11 place-items-center rounded-full backdrop-blur-md transition active:scale-95 disabled:opacity-40 ${
                    stamp ? 'bg-paper text-ink' : 'bg-black/40 text-paper'
                  }`}
                >
                  <span className="text-[10px] leading-none font-bold tracking-[0.06em]">DATE</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMirror}
                  disabled={busy}
                  aria-label={mirror ? 'Turn mirror off' : 'Turn mirror on'}
                  aria-pressed={mirror}
                  className="grid h-11 w-11 place-items-center rounded-full bg-black/40 text-paper backdrop-blur-md transition active:scale-95 disabled:opacity-40"
                >
                  <MirrorIcon />
                </button>
                {torchAvailable && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    disabled={busy}
                    aria-label={torchOn ? 'Turn light off' : 'Turn light on'}
                    aria-pressed={torchOn}
                    className={`grid h-11 w-11 place-items-center rounded-full backdrop-blur-md transition active:scale-95 disabled:opacity-40 ${
                      torchOn ? 'bg-paper text-ink' : 'bg-black/40 text-paper'
                    }`}
                  >
                    <TorchIcon />
                  </button>
                )}
              </div>
            )}

            {retake && ready && !error && !busy && (
              <div className="absolute top-3 left-3 rounded-full bg-black/45 px-3 py-1.5 text-[12px] font-semibold text-paper backdrop-blur-md">
                Retaking {retake.index + 1} of {retake.total}
              </div>
            )}

            {busy && (retake || layout.shots > 1) && (
              <div className="absolute top-3 left-3 rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-semibold text-paper tabular-nums backdrop-blur-md">
                {shotIndex} / {retake ? retake.total : layout.shots}
              </div>
            )}

            {ready && !error && !busy && (
              <div className="absolute bottom-[calc(4.5%_+_6.2cqw_+_0.5rem)] left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-black/45 p-0.5 backdrop-blur-md select-none">
                {ZOOMS.map((value) => {
                  const active = zoom === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Zoom ${value}×`}
                      onClick={() => setZoom(value)}
                      className={`h-10 min-w-11 rounded-full px-2.5 text-[12px] font-semibold transition active:scale-95 ${
                        active ? 'bg-paper text-ink' : 'text-paper/90'
                      }`}
                    >
                      {value}×
                    </button>
                  )
                })}
              </div>
            )}

            {stamp && ready && !error && (
              <DateStamp text={today} shotAspect={spec.shotW / spec.shotH} />
            )}

            {countdown != null && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <span
                  key={countdown}
                  style={{ animationDuration: `${COUNT_MS}ms` }}
                  className="animate-count-pop font-serif text-[clamp(72px,30cqw,132px)] leading-none font-semibold text-paper [text-shadow:0_4px_24px_rgba(0,0,0,0.55)]"
                >
                  {countdown}
                </span>
              </div>
            )}

            {poseCue && !countdown && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="animate-fade-in flex flex-col items-center gap-1.5">
                  <span className="font-serif text-[clamp(22px,6cqw,30px)] leading-none text-paper italic [text-shadow:0_4px_24px_rgba(0,0,0,0.55)]">
                    Get ready
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-paper/85 uppercase [text-shadow:0_2px_10px_rgba(0,0,0,0.6)]">
                    Photo {poseCue.next} of {poseCue.total}
                  </span>
                </div>
              </div>
            )}

            {developing && (
              <div className="absolute inset-0 grid place-items-center bg-black/45 backdrop-blur-[2px]">
                <span className="animate-pulse font-serif text-[22px] text-paper italic">
                  Developing…
                </span>
              </div>
            )}

            {busy && !developing && (
              <button
                type="button"
                onClick={stopSession}
                className="absolute bottom-3 left-1/2 min-h-9 -translate-x-1/2 rounded-full bg-black/45 px-4 text-[12px] font-semibold text-paper backdrop-blur-md transition active:scale-95"
              >
                Cancel
              </button>
            )}

            <div
              className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-100 ${
                flash ? 'opacity-95' : 'opacity-0'
              }`}
            />
          </div>
        </section>

        <section className="flex flex-col gap-3 select-none wide:gap-4">
          {!retake && (
            <div>
              <h2 className="mb-1.5 text-[10.5px] font-semibold tracking-[0.16em] text-ink-soft uppercase">
                Layout
              </h2>
              <div className="grid grid-cols-5 gap-1">
                {LAYOUTS.map((item) => {
                  const active = item.id === layoutId
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={busy}
                      aria-pressed={active}
                      onClick={() => onUpdatePrefs({ layoutId: item.id })}
                      className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-1 transition active:scale-95 disabled:opacity-50"
                    >
                      <span
                        className={`grid h-11 w-full max-w-[72px] place-items-center rounded-xl border transition ${
                          active ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'
                        }`}
                      >
                        <LayoutGlyph id={item.id} className="h-5 w-5" />
                      </span>
                      <span
                        className={`max-w-full text-center text-[11.5px] leading-none ${
                          active ? 'font-bold text-ink' : 'font-medium text-ink-soft'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center">
            <div className="flex justify-center">
              <ToolButton
                label="Flip"
                onClick={handleFlip}
                disabled={!canShoot}
                icon={<FlipIcon />}
              />
            </div>
            <button
              type="button"
              onClick={handleShutter}
              disabled={!canShoot}
              aria-label="Take photo"
              className="relative grid h-[78px] w-[78px] place-items-center rounded-full border-[3px] border-ink transition active:scale-95 disabled:opacity-40"
            >
              <span
                className={`h-[58px] w-[58px] rounded-full bg-ink transition-transform duration-200 ${
                  busy ? 'scale-75' : ''
                }`}
              />
            </button>
            <div className="flex justify-center">
              <ToolButton
                label={filter.label}
                aria-label={`Change filter (currently ${filter.label})`}
                aria-haspopup="dialog"
                onClick={onOpenFilters}
                disabled={busy}
                pressed={filter.id !== 'original'}
                icon={<FilterSwatch filter={filter} className="h-[34px] w-[34px]" />}
                className="w-14 max-[359px]:w-[52px]"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function ToolButton({ label, icon, onClick, disabled, pressed, className = '', ...props }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      {...props}
      className={`flex flex-col items-center gap-1 rounded-2xl px-0.5 py-1 transition active:scale-95 disabled:opacity-40 min-[360px]:px-1 ${className}`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition ${
          pressed ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'
        }`}
      >
        {icon}
      </span>
      <span className="text-[9.5px] leading-none font-semibold tracking-[0.06em] whitespace-nowrap text-ink-soft uppercase min-[360px]:text-[10.5px] min-[360px]:tracking-[0.14em]">
        {label}
      </span>
    </button>
  )
}
