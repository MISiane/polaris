// Decides what Android's back button does, topmost transient UI first.
export function backAction({
  confirmDiscardOpen,
  settingsOpen,
  filterOpen,
  themeOpen,
  retake,
  hasResult,
}) {
  if (confirmDiscardOpen) return 'cancel-discard'
  if (settingsOpen) return 'close-settings'
  if (filterOpen) return 'close-filters'
  if (themeOpen) return 'close-theme'
  if (retake != null) return 'cancel-retake'
  if (hasResult) return 'request-discard'
  return 'discard'
}
