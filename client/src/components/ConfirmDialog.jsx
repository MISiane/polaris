import { useEffect, useRef } from 'react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null)
  const previousRef = useRef(null)

  useEffect(() => {
    if (!open) return
    // Remember the element that had focus before the dialog opened so it can be restored.
    previousRef.current = document.activeElement
    cancelRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const previous = previousRef.current
      previousRef.current = null
      if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus()
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      <button
        type="button"
        aria-label="Cancel discard"
        tabIndex={-1}
        onClick={onCancel}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/35 backdrop-blur-[2px]"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="animate-sheet-up relative w-full max-w-sm max-h-[calc(100dvh_-_1.5rem)] overflow-y-auto overscroll-contain rounded-[28px] bg-paper px-6 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_24px_60px_rgba(27,25,22,0.25)]"
      >
        <h2 id="confirm-title" className="font-serif text-[24px] font-semibold tracking-tight">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          {message}
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-12 flex-1 rounded-full border border-line bg-card px-4 text-[15px] font-semibold text-ink transition active:scale-[0.98]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm()}
            className="min-h-12 flex-1 rounded-full bg-danger px-4 text-[15px] font-semibold text-paper transition active:scale-[0.98]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
