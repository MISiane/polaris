import { useMemo } from 'react'
import Header from './Header.jsx'
import FilterSwatch from './FilterSwatch.jsx'
import ThemeSwatch from './ThemeSwatch.jsx'
import { ChevronDownIcon, DownloadIcon, PrintIcon, ShareIcon, TrashIcon } from './Icons.jsx'
import { FILTERS, clampStrength } from '../utils/presets.js'
import { getTheme } from '../utils/themes.js'
import { rawThumb, thumbSize } from '../utils/compose.js'
import { downloadBlob, shareBlob } from '../utils/share.js'
import { photoFilename } from '../utils/date.js'

export default function ResultScreen({
  result,
  onRequestDiscard,
  onNotify,
  onOpenFilters,
  onOpenTheme,
  onRetake,
  busy = false,
  controlsHidden = false,
}) {
  const filter = FILTERS.find((item) => item.id === result.filterId) ?? FILTERS[0]
  const strengthPercent = Math.round(clampStrength(result.filterStrength ?? 1) * 100)
  const partialLook = filter.id !== 'original' && strengthPercent < 100
  const theme = getTheme(result.themeId)
  const title = (result.title ?? '').trim()
  const thumbs = useMemo(() => {
    if (result.raws.length <= 1) return []
    return result.raws.map((raw) => {
      const { width, height } = thumbSize(raw)
      return { src: rawThumb(raw), width, height }
    })
  }, [result.raws])

  // Saving, sharing and printing keep the result open so several versions can be made; Discard ends the session.
  function handleDownload() {
    downloadBlob(result.blob, photoFilename(new Date()))
    onNotify(savedMessage())
  }

  async function handleShare() {
    const outcome = await shareBlob(result.blob, photoFilename(new Date()))
    if (outcome === 'downloaded') onNotify(savedMessage())
  }

  function handlePrint() {
    window.print()
  }

  return (
    <div className="flex h-full flex-col">
      <Header />

      <main
        className={`mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${
          controlsHidden
            ? 'wide:max-w-none wide:px-6'
            : 'wide:grid wide:max-w-[920px] wide:grid-cols-[minmax(0,1fr)_300px] wide:gap-6 wide:px-6'
        }`}
      >
        <div
          aria-busy={busy}
          className="relative flex min-h-0 flex-1 items-center justify-center py-2 wide:h-full"
        >
          <img
            key={result.url}
            src={result.url}
            alt="Your finished photo"
            width={result.width}
            height={result.height}
            fetchPriority="high"
            className="animate-fade-in max-h-full max-w-full h-auto w-auto rounded-[6px] object-contain shadow-[0_22px_50px_-20px_rgba(27,25,22,0.5)]"
          />
          {busy && (
            <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3.5 py-1.5 text-[12px] font-semibold text-paper">
              Updating photo…
            </span>
          )}
        </div>

        {!controlsHidden && (
        <div className="wide:flex wide:h-full wide:flex-col wide:justify-center">
          <p
            className={`mx-auto mt-2 mb-2.5 max-w-[34ch] text-center text-[13px] leading-relaxed text-ink-soft wide:mb-5 ${
              thumbs.length > 1 ? 'max-[379px]:hidden' : ''
            }`}
          >
            Polaris doesn't keep photos. Choose what to do with this one; you can save as many versions as you like before Discard.
          </p>
          <div className="flex flex-col gap-2">
            {thumbs.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-[11px] font-semibold tracking-[0.12em] text-ink-soft uppercase">
                  Retake
                </span>
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  {thumbs.map((thumb, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => onRetake(index)}
                      disabled={busy}
                      aria-label={`Retake photo ${index + 1} of ${thumbs.length}`}
                      className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-line bg-card transition active:scale-95 disabled:opacity-50"
                    >
                      <img
                        src={thumb.src}
                        alt=""
                        width={thumb.width}
                        height={thumb.height}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute right-0 bottom-0 rounded-tl-md bg-ink/80 px-1 text-[9px] leading-[1.4] font-bold text-paper">
                        {index + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenFilters}
              aria-haspopup="dialog"
              aria-label={`Change filter (currently ${filter.label}${partialLook ? ` at ${strengthPercent}%` : ''})`}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-full border border-line bg-card px-3.5 text-left transition active:scale-[0.98]"
            >
              <FilterSwatch filter={filter} className="h-7 w-7" />
              <span className="flex-1 text-[13px] text-ink-soft">
                Look <span className="font-semibold text-ink">{filter.label}</span>
                {partialLook && <span className="tabular-nums"> · {strengthPercent}%</span>}
              </span>
              <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-soft uppercase">
                Change
              </span>
              <ChevronDownIcon className="h-4 w-4 shrink-0 text-ink-soft" />
            </button>
            <button
              type="button"
              onClick={onOpenTheme}
              aria-haspopup="dialog"
              aria-label={`Change theme, title and date (theme ${theme.label}${title ? `, title ${title}` : ', no title'}, date ${result.stamp ? 'on' : 'off'})`}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-full border border-line bg-card px-3.5 text-left transition active:scale-[0.98]"
            >
              <ThemeSwatch theme={theme} className="h-7 w-7" />
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] text-ink-soft">
                <span className="shrink-0">
                  Theme <span className="font-semibold text-ink">{theme.label}</span>
                </span>
                {title && <span className="truncate">· {title}</span>}
              </span>
              <span className="shrink-0 text-[11px] font-semibold tracking-[0.12em] text-ink-soft uppercase">
                {title ? 'Edit' : 'Add title'}
              </span>
              <ChevronDownIcon className="h-4 w-4 shrink-0 text-ink-soft" />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={busy}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-paper transition active:scale-[0.98] disabled:opacity-50"
            >
              <DownloadIcon />
              Download/Save
            </button>
            <div className="grid grid-cols-3 gap-2.5">
              <ActionButton label="Share" icon={<ShareIcon />} onClick={handleShare} disabled={busy} />
              <ActionButton label="Print" icon={<PrintIcon />} onClick={handlePrint} disabled={busy} />
              <ActionButton
                label="Discard"
                icon={<TrashIcon />}
                onClick={() => onRequestDiscard()}
                tone="danger"
              />
            </div>
          </div>
        </div>
        )}
      </main>

      <div className="print-sheet" aria-hidden="true">
        <img src={result.url} alt="" width={result.width} height={result.height} />
      </div>
    </div>
  )
}

function savedMessage() {
  const touch =
    window.matchMedia?.('(pointer: coarse)').matches || (navigator.maxTouchPoints ?? 0) > 0
  return touch
    ? 'Saved to Downloads. Share → Save to Photos puts it in your gallery.'
    : 'Saved to your Downloads folder'
}

function ActionButton({ label, icon, onClick, tone, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-line bg-card px-2 text-[14px] font-semibold transition active:scale-[0.97] disabled:opacity-50 ${
        tone === 'danger' ? 'text-danger' : 'text-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
