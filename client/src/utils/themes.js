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
  { id: 'sunset', label: 'Sunset', from: '#ffc46b', to: '#b83b56', ink: '#fff6ea', style: 'display' },
  { id: 'mint', label: 'Mint', from: '#e2f7ec', to: '#8fd8b8', ink: '#12463a', style: 'serif' },
]

export function getTheme(id) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0]
}

// Title fonts offered on the Result screen. `upper` and `spacing` match how the canvas draws the title;
// `family` uses system fonts only so the picker preview and the saved photo stay offline and alike.
export const FONTS = [
  {
    id: 'classic',
    label: 'Classic',
    family: '"Iowan Old Style", "Palatino Linotype", Georgia, serif',
    weight: 600,
    italic: true,
    upper: false,
    spacing: 0,
  },
  {
    id: 'bold',
    label: 'Bold',
    family: '"Avenir Next", "Segoe UI", system-ui, sans-serif',
    weight: 800,
    italic: false,
    upper: true,
    spacing: 0.07,
  },
  {
    id: 'type',
    label: 'Typewriter',
    family: '"Courier New", Courier, monospace',
    weight: 700,
    italic: false,
    upper: true,
    spacing: 0.06,
  },
  {
    id: 'script',
    label: 'Script',
    family: '"Segoe Script", "Bradley Hand", "Snell Roundhand", cursive',
    weight: 600,
    italic: true,
    upper: false,
    spacing: 0,
  },
]

// The font used for the title: an explicit pick, otherwise the theme's default style until one is picked.
export function getTitleFont(fontId, theme) {
  const picked = FONTS.find((font) => font.id === fontId)
  if (picked) return picked
  return FONTS.find((font) => font.id === (theme?.style === 'display' ? 'bold' : 'classic'))
}

export function fontCanvas(font, size) {
  return `${font.italic ? 'italic ' : ''}${font.weight} ${size}px ${font.family}`
}
