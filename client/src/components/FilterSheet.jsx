import { useEffect, useRef } from 'react'
import { CloseIcon } from './Icons.jsx'
import FilterSwatch from './FilterSwatch.jsx'
import { FILTERS, clampStrength } from '../utils/presets.js'

export default function FilterSheet({
  open,
  onClose,
  filterId,
  filterStrength = 1,
  onChange,
  onStrengthChange,
  docked = false,
}) {
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const isOriginal = filterId === 'original'
  const percent = Math.round(clampStrength(filterStrength) * 100)

  // Docked beside the Result photo instead of overlaying it, so the whole photo stays visible.
  const panel = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      className={
        docked
          ? 'animate-sheet-up relative max-h-[58dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[28px] bg-paper px-5 pt-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(27,25,22,0.18)] wide:h-full wide:max-h-none wide:max-w-none wide:rounded-none wide:border-l wide:border-line wide:px-5 wide:pt-5 wide:pb-5 wide:shadow-none'
          : 'animate-sheet-up relative max-h-[calc(100dvh_-_0.75rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[28px] bg-paper px-5 pt-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(27,25,22,0.18)] sm:rounded-[28px] sm:px-6 sm:pt-4 sm:pb-5 sm:shadow-[0_24px_60px_rgba(27,25,22,0.25)]'
      }
    >
      <div
        className={`mx-auto mb-2 h-1 w-9 rounded-full bg-line ${
          docked ? 'wide:hidden' : 'sm:hidden'
        }`}
      />
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-[22px] font-semibold tracking-tight sm:text-[24px]">
          Filters
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close filters"
          className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition active:scale-95"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-x-2 gap-y-2 select-none">
        {FILTERS.map((item) => {
          const active = item.id === filterId
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(item.id)}
              className="flex min-w-0 flex-col items-center gap-1 rounded-2xl px-0.5 py-0.5 transition active:scale-95"
            >
              <FilterSwatch
                filter={item}
                className={`h-12 w-12 ${
                  active
                    ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper'
                    : 'ring-1 ring-black/10'
                }`}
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

      <div className="mt-3 border-t border-line pt-2">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="filter-strength"
            className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${
              isOriginal ? 'text-ink-soft/50' : 'text-ink-soft'
            }`}
          >
            Strength
          </label>
          <output
            htmlFor="filter-strength"
            className={`text-[13px] font-semibold tabular-nums ${
              isOriginal ? 'text-ink-soft/50' : 'text-ink'
            }`}
          >
            {percent}%
          </output>
        </div>
        <input
          id="filter-strength"
          name="filter-strength"
          type="range"
          min="0"
          max="100"
          step="5"
          value={percent}
          disabled={isOriginal}
          onChange={(event) => onStrengthChange(Number(event.target.value) / 100)}
          className="h-11 w-full cursor-pointer accent-ink disabled:cursor-default disabled:opacity-40"
        />
      </div>
    </div>
  )

  if (docked) {
    return (
      <div className="flex w-full shrink-0 justify-center wide:h-full wide:w-[380px] wide:items-stretch">
        {panel}
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Lighter than Settings so the live preview stays readable while comparing filters. */}
      <button
        type="button"
        aria-label="Close filters"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/20"
      />
      {panel}
    </div>
  )
}
