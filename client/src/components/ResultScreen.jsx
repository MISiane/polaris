import { useEffect, useRef } from 'react'
import Header from './Header.jsx'
import FilterSwatch from './FilterSwatch.jsx'
import { ChevronDownIcon, DownloadIcon, PrintIcon, ShareIcon, TrashIcon } from './Icons.jsx'
import { FILTERS } from '../utils/presets.js'
import { downloadBlob, shareBlob } from '../utils/share.js'
import { photoFilename } from '../utils/date.js'

export default function ResultScreen({
  result,
  onFinish,
  onOpenFilters,
  filterId,
  busy = false,
}) {
  const printRequested = useRef(false)
  const filter = FILTERS.find((item) => item.id === filterId) ?? FILTERS[0]

  useEffect(() => () => URL.revokeObjectURL(result.url), [result.url])

  // Printing is a terminal action: once the print dialog closes, the session ends.
  useEffect(() => {
    const onAfterPrint = () => {
      if (!printRequested.current) return
      printRequested.current = false
      onFinish()
    }
    window.addEventListener('afterprint', onAfterPrint)
    return () => window.removeEventListener('afterprint', onAfterPrint)
  }, [onFinish])

  function handleDownload() {
    downloadBlob(result.blob, photoFilename(new Date()))
    onFinish(savedMessage())
  }

  async function handleShare() {
    const outcome = await shareBlob(result.blob, photoFilename(new Date()))
    if (outcome === 'shared') onFinish()
    else if (outcome === 'downloaded') onFinish(savedMessage())
  }

  function handlePrint() {
    printRequested.current = true
    window.print()
  }

  return (
    <div className="flex h-full flex-col">
      <Header />

      <main className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:grid wide:max-w-[920px] wide:grid-cols-[minmax(0,1fr)_300px] wide:gap-6 wide:px-6">
        <div
          aria-busy={busy}
          className="relative flex min-h-0 flex-1 items-center justify-center py-2 wide:h-full"
        >
          <img
            key={result.url}
            src={result.url}
            alt="Your finished photo"
            className="animate-fade-in max-h-full max-w-full rounded-[6px] object-contain shadow-[0_22px_50px_-20px_rgba(27,25,22,0.5)]"
          />
          {busy && (
            <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3.5 py-1.5 text-[12px] font-semibold text-paper">
              Applying look…
            </span>
          )}
        </div>

        <div className="wide:flex wide:h-full wide:flex-col wide:justify-center">
          <p className="mx-auto mt-2 mb-3 max-w-[34ch] text-center text-[13px] leading-relaxed text-ink-soft wide:mb-5">
            Polaris doesn't keep photos. Choose what to do with this one.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onOpenFilters}
              aria-haspopup="dialog"
              aria-label={`Change filter (currently ${filter.label})`}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-full border border-line bg-card px-3.5 text-left transition active:scale-[0.98]"
            >
              <FilterSwatch filter={filter} className="h-7 w-7" />
              <span className="flex-1 text-[13px] text-ink-soft">
                Look <span className="font-semibold text-ink">{filter.label}</span>
              </span>
              <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-soft uppercase">
                Change
              </span>
              <ChevronDownIcon className="h-4 w-4 text-ink-soft" />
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
                onClick={() => onFinish()}
                tone="danger"
              />
            </div>
          </div>
        </div>
      </main>

      <div className="print-sheet" aria-hidden="true">
        <img src={result.url} alt="" />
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
