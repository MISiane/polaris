import { useEffect, useRef } from 'react'
import { CloseIcon } from './Icons.jsx'
import ThemeSwatch from './ThemeSwatch.jsx'
import ToggleRow from './ToggleRow.jsx'
import { FONTS, THEMES, TITLE_MAX, getTheme, getTitleFont } from '../utils/themes.js'

export default function ThemeSheet({
  open,
  onClose,
  themeId,
  title,
  fontId,
  stamp,
  onThemeChange,
  onTitleChange,
  onFontChange,
  onStampChange,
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

  const activeFont = getTitleFont(fontId, getTheme(themeId))

  // Docked beside the Result photo instead of overlaying it, so the whole photo stays visible.
  const panel = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theme"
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
          Theme
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close theme"
          className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition active:scale-95"
        >
          <CloseIcon />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-x-2 gap-y-2 select-none">
        {THEMES.map((theme) => {
          const active = theme.id === themeId
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={active}
              onClick={() => onThemeChange(theme.id)}
              className="flex min-w-0 flex-col items-center gap-1 rounded-2xl px-0.5 py-0.5 transition active:scale-95"
            >
              <ThemeSwatch
                theme={theme}
                className={`h-11 w-11 ${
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
                {theme.label}
              </span>
            </button>
          )
        })}
      </div>

      <label
        htmlFor="photo-title"
        className="mt-3 block text-[11px] font-semibold tracking-[0.16em] text-ink-soft uppercase"
      >
        Title below photo
      </label>
      <input
        id="photo-title"
        name="photo-title"
        type="text"
        value={title}
        maxLength={TITLE_MAX}
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="Optional — e.g. Summer ’26"
        autoComplete="off"
        enterKeyHint="done"
        className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-[15px] text-ink placeholder:text-ink-soft/70 focus:border-ink"
      />

      <span
        id="title-font-label"
        className="mt-3 block text-[11px] font-semibold tracking-[0.16em] text-ink-soft uppercase"
      >
        Title font
      </span>
      <div
        role="group"
        aria-labelledby="title-font-label"
        className="mt-1.5 grid grid-cols-4 gap-1.5"
      >
        {FONTS.map((font) => {
          const active = font.id === activeFont.id
          return (
            <button
              key={font.id}
              type="button"
              aria-pressed={active}
              onClick={() => onFontChange(font.id)}
              style={{
                fontFamily: font.family,
                fontWeight: font.weight,
                fontStyle: font.italic ? 'italic' : 'normal',
              }}
              className={`min-h-11 min-w-0 rounded-xl border px-0.5 text-[9.5px] leading-none whitespace-nowrap transition active:scale-95 min-[360px]:text-[11.5px] ${
                active
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-card text-ink'
              }`}
            >
              {font.label}
            </button>
          )
        })}
      </div>

      <div className="mt-3 border-t border-line pt-1.5">
        <ToggleRow label="Date imprint" checked={stamp} onChange={onStampChange} />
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
      {/* Lighter than Settings so the photo stays readable while trying themes. */}
      <button
        type="button"
        aria-label="Close theme"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/20"
      />
      {panel}
    </div>
  )
}
