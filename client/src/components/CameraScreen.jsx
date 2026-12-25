import { useEffect, useRef, useState } from 'react'
import Header from './Header.jsx'
import {
  AlertIcon,
  DateIcon,
  FlipIcon,
  LayoutGlyph,
  MirrorIcon,
  SettingsIcon,
  TorchIcon,
} from './Icons.jsx'
import { useCamera } from '../hooks/useCamera.js'
import { FILTERS } from '../utils/presets.js'
import { LAYOUTS, getLayoutSpec } from '../utils/layouts.js'
import { canvasToBlob, captureShot, composeLayout } from '../utils/compose.js'
import { formatFilmDate } from '../utils/date.js'
import { playShutter, playTick } from '../utils/feedback.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const COUNT_MS = 1000
const FLASH_MS = 200
const POSE_GAP_MS = 1200
const DEVELOP_MS = 450
const SWATCH =
  'linear-gradient(135deg, #e8b78a 0%, #b96f4a 38%, #3c5a6b 72%, #f3dfbf 100%)'

export default function CameraScreen({ onCapture, onOpenSettings, prefs, onUpdatePrefs }) {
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

  const { layoutId, filterId, stamp } = prefs
  const [busy, setBusy] = useState(false)
  const [countdown, setCountdown] = useState(null)
  const [shotIndex, setShotIndex] = useState(0)
  const [flash, setFlash] = useState(false)
  const [developing, setDeveloping] = useState(false)
  const [today] = useState(() => formatFilmDate(new Date()))
  const runIdRef = useRef(0)

  useEffect(
    () => () => {
      runIdRef.current += 1
    },
    [],
  )

  const layout = LAYOUTS.find((item) => item.id === layoutId) ?? LAYOUTS[0]
  const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0]
  const canShoot = ready && !busy

  function stopSession() {
    runIdRef.current += 1
    setBusy(false)
    setCountdown(null)
    setShotIndex(0)
    setFlash(false)
    setDeveloping(false)
  }

  async function handleShutter() {
    if (!ready || busy) return
    const video = videoRef.current
    if (!video) return

    const runId = ++runIdRef.current
    const spec = getLayoutSpec(layoutId)
    const filterCss = filter.css
    const shots = []
    setBusy(true)
    setShotIndex(1)

    try {
      for (let i = 0; i < spec.shots; i += 1) {
        setShotIndex(i + 1)
        for (let n = 3; n >= 1; n -= 1) {
          if (runIdRef.current !== runId) return
          setCountdown(n)
          playTick(n, prefs)
          await wait(COUNT_MS)
        }
        if (runIdRef.current !== runId) return

        setCountdown(null)
        setFlash(true)
        playShutter(prefs)
        shots.push(captureShot(video, { mirror, filterCss, stamp, date: new Date() }))
        await wait(FLASH_MS)
        if (runIdRef.current !== runId) return
        setFlash(false)

        if (i < spec.shots - 1) {
          await wait(POSE_GAP_MS)
          if (runIdRef.current !== runId) return
        }
      }

      setDeveloping(true)
      const canvas = composeLayout(shots, layoutId)
      const [blob] = await Promise.all([canvasToBlob(canvas), wait(DEVELOP_MS)])
      if (runIdRef.current !== runId) return
      runIdRef.current += 1
      onCapture({
        blob,
        url: URL.createObjectURL(blob),
        width: canvas.width,
        height: canvas.height,
        layoutId,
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
          <button
            type="button"
            onClick={onOpenSettings}
            disabled={busy}
            aria-label="Open settings"
            className="grid h-11 w-11 place-items-center rounded-full text-ink transition active:scale-95 disabled:opacity-40"
          >
            <SettingsIcon className="h-[22px] w-[22px]" />
          </button>
        }
      />

      <main className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:grid wide:max-w-[920px] wide:grid-cols-[minmax(0,1fr)_300px] wide:items-center wide:gap-6 wide:px-6">
        <section className="flex min-h-0 flex-1 items-center justify-center wide:h-full">
          <div className="relative aspect-[3/4] w-[min(100%,calc((100dvh_-_350px)*0.75))] max-w-[520px] overflow-hidden rounded-[26px] bg-[#12110f] shadow-[0_18px_40px_-18px_rgba(27,25,22,0.45)] [container-type:inline-size] wide:w-[min(100%,calc((100dvh_-_84px)*0.75))]">
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              style={{ filter: filter.css, transform: mirror ? 'scaleX(-1)' : 'none' }}
              playsInline
              muted
              autoPlay
              aria-label="Camera preview"
            />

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
                  onClick={retry}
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

            {busy && layout.shots > 1 && (
              <div className="absolute top-3 left-3 rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-semibold text-paper tabular-nums backdrop-blur-md">
                {shotIndex} / {layout.shots}
              </div>
            )}

            {stamp && ready && !error && (
              <div className="pointer-events-none absolute right-[5%] bottom-[4.5%] font-film text-[5.2cqw] leading-none font-bold tracking-[0.02em] text-[#f6ebd4] [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">
                {today}
              </div>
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

          <div>
            <h2 className="mb-0.5 text-[10.5px] font-semibold tracking-[0.16em] text-ink-soft uppercase">
              Filter
            </h2>
            <div className="grid grid-cols-6 gap-0.5">
              {FILTERS.map((item) => {
                const active = item.id === filterId
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    onClick={() => onUpdatePrefs({ filterId: item.id })}
                    className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-1 transition active:scale-95 disabled:opacity-50"
                  >
                    <span
                      className={`h-11 w-11 rounded-full transition ${
                        active
                          ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper'
                          : 'ring-1 ring-black/10'
                      }`}
                      style={{ background: SWATCH, filter: item.css }}
                    />
                    <span
                      className={`max-w-full text-center text-[11.5px] leading-[1.15] ${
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

          <div className="grid grid-cols-[1fr_auto_1fr] items-center wide:pt-1">
            <ToolButton label="Flip" onClick={flip} disabled={!canShoot} icon={<FlipIcon />} />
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
            <ToolButton
              label="Date"
              onClick={() => onUpdatePrefs({ stamp: !stamp })}
              disabled={busy}
              pressed={stamp}
              icon={<DateIcon />}
            />
          </div>
        </section>
      </main>
    </div>
  )
}

function ToolButton({ label, icon, onClick, disabled, pressed }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className="flex flex-col items-center gap-1 justify-self-center rounded-2xl px-3 py-1 transition active:scale-95 disabled:opacity-40"
    >
      <span
        className={`grid h-11 w-11 place-items-center rounded-full border transition ${
          pressed ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'
        }`}
      >
        {icon}
      </span>
      <span className="text-[10.5px] font-semibold tracking-[0.14em] text-ink-soft uppercase">
        {label}
      </span>
    </button>
  )
}
