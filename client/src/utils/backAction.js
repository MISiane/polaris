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

// Like backAction, plus whether Android's back should keep the history guard armed.
export function backOutcome(state) {
  const action = backAction(state)
  switch (action) {
    case 'cancel-discard':
    case 'close-settings':
    case 'close-filters':
    case 'close-theme':
      return { action, staysGuarded: Boolean(state.hasResult) }
    case 'cancel-retake':
    case 'request-discard':
      return { action, staysGuarded: true }
    default:
      return { action, staysGuarded: false }
  }
}
