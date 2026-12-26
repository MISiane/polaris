import { LAYOUTS } from './layouts.js'
import { FILTERS, clampStrength } from './presets.js'
import { DEFAULT_THEME_ID, THEMES } from './themes.js'

export const PREFS_KEY = 'polaris:prefs:v1'

// Countdown seconds offered in Settings; 0 shoots immediately.
export const TIMER_OPTIONS = [0, 3, 5, 10]

export const DEFAULT_PREFS = {
  sound: true,
  haptics: true,
  layoutId: 'single',
  filterId: 'original',
  filterStrength: 1,
  stamp: true,
  grid: false,
  timer: 3,
  themeId: DEFAULT_THEME_ID,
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
    filterStrength: clampStrength(source.filterStrength),
    stamp: typeof source.stamp === 'boolean' ? source.stamp : DEFAULT_PREFS.stamp,
    grid: typeof source.grid === 'boolean' ? source.grid : DEFAULT_PREFS.grid,
    timer: TIMER_OPTIONS.includes(source.timer) ? source.timer : DEFAULT_PREFS.timer,
    themeId: THEMES.some((item) => item.id === source.themeId)
      ? source.themeId
      : DEFAULT_PREFS.themeId,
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
