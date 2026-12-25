import { useEffect, useRef } from 'react'
import { CloseIcon, DownloadIcon } from './Icons.jsx'

export default function SettingsSheet({ open, onClose, install }) {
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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close settings"
        tabIndex={-1}
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/35 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="animate-sheet-up relative w-full max-w-md rounded-t-[28px] bg-paper px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(27,25,22,0.18)] sm:rounded-[28px] sm:pb-6 sm:shadow-[0_24px_60px_rgba(27,25,22,0.25)]"
      >
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-[26px] font-semibold tracking-tight">Settings</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-ink transition active:scale-95"
          >
            <CloseIcon />
          </button>
        </div>

        <section className="mt-5">
          <h3 className="text-[11px] font-semibold tracking-[0.16em] text-ink-soft uppercase">
            Install
          </h3>
          {install.installed ? (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              Polaris is installed on this device and works offline.
            </p>
          ) : install.canInstall ? (
            <button
              type="button"
              onClick={install.install}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper transition active:scale-[0.98]"
            >
              <DownloadIcon />
              Install Polaris
            </button>
          ) : (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              In Chrome, open the menu{' '}
              <span className="font-semibold" aria-hidden="true">
                ⋮
              </span>{' '}
              and choose <span className="font-semibold">Add to Home screen</span>. Once installed,
              Polaris works offline.
            </p>
          )}
        </section>

        <section className="mt-5 border-t border-line pt-5">
          <h3 className="text-[11px] font-semibold tracking-[0.16em] text-ink-soft uppercase">
            About
          </h3>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            Polaris never stores your photos.{' '}
            <span className="font-semibold">Download/Save</span> puts the image in your Downloads
            folder, and <span className="font-semibold">Share</span> can send it or save it to
            Photos.
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-ink-soft">Polaris · Version 1.0.0</p>
      </div>
    </div>
  )
}
