import { LAYOUTS } from './layouts.js'
import { FILTERS } from './presets.js'

export const PREFS_KEY = 'polaris:prefs:v1'

export const DEFAULT_PREFS = {
  sound: true,
  haptics: true,
  layoutId: 'single',
  filterId: 'original',
  stamp: true,
}

// Keeps only known preference keys with the right types, so stored junk can never break the UI.
export function sanitizePrefs(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  return {
    sound: typeof source.sound === 'boolean' ? source.sound : DEFAULT_PREFS.sound,
    haptics: typeof source.haptics === 'boolean' ? source.haptics : DEFAULT_PREFS.haptics,
    layoutId: LAYOUTS.some((item) => item.id === source.layoutId)
      ? source.layoutId
      : DEFAULT_PREFS.layoutId,
    filterId: FILTERS.some((item) => item.id === source.filterId)
      ? source.filterId
      : DEFAULT_PREFS.filterId,
    stamp: typeof source.stamp === 'boolean' ? source.stamp : DEFAULT_PREFS.stamp,
  }
}

export function loadPrefs(storage) {
  try {
    const store = storage ?? globalThis.localStorage
    return sanitizePrefs(JSON.parse(store?.getItem(PREFS_KEY) ?? 'null'))
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function savePrefs(prefs, storage) {
  try {
    const store = storage ?? globalThis.localStorage
    store?.setItem(PREFS_KEY, JSON.stringify(sanitizePrefs(prefs)))
  } catch {
    // Storage can be blocked or full; preferences then last for this session only.
  }
}
