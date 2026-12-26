// Print themes for the photo frame. `from` → `to` paints a diagonal gradient; `ink` colors the title.
export const TITLE_MAX = 32

export const DEFAULT_THEME_ID = 'paper'

export const THEMES = [
  { id: 'paper', label: 'Paper', from: '#fcfbf7', to: '#efeae0', ink: '#1b1916', style: 'serif' },
  { id: 'noir', label: 'Noir', from: '#201d1a', to: '#090807', ink: '#f8f3e9', style: 'display' },
  { id: 'sky', label: 'Sky', from: '#a9d8fb', to: '#3977c2', ink: '#ffffff', style: 'display' },
  { id: 'cherry', label: 'Cherry', from: '#e75a4f', to: '#ad1f2c', ink: '#fff6ea', style: 'display' },
  { id: 'blush', label: 'Blush', from: '#fde8ee', to: '#f3b5ca', ink: '#b02e5c', style: 'serif' },
  { id: 'lilac', label: 'Lilac', from: '#ebe0fb', to: '#b392e4', ink: '#38255e', style: 'display' },
]

export function getTheme(id) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0]
}
