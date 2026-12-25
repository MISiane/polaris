export const SHOT_W = 1080
export const SHOT_H = 1440
export const FRAME_COLOR = '#fcfbf7'

export const LAYOUTS = [
  { id: 'single', label: 'Single', shots: 1 },
  { id: 'polaroid', label: 'Polaroid', shots: 1 },
  { id: 'strip3', label: 'Strip 3', shots: 3 },
  { id: 'strip4', label: 'Strip 4', shots: 4 },
  { id: 'grid4', label: 'Grid 4', shots: 4 },
]

const CELL_W = 720
const CELL_H = 960
const STRIP_GAP = 26
const STRIP_X = 44
const STRIP_TOP = 60

function stripCells(count) {
  return Array.from({ length: count }, (_, i) => ({
    x: STRIP_X,
    y: STRIP_TOP + i * (CELL_H + STRIP_GAP),
    w: CELL_W,
    h: CELL_H,
  }))
}

const SPECS = {
  single: {
    width: 1176,
    height: 1536,
    cells: [{ x: 48, y: 48, w: 1080, h: 1440 }],
  },
  polaroid: {
    width: 1208,
    height: 1744,
    cells: [{ x: 64, y: 64, w: 1080, h: 1440 }],
  },
  strip3: {
    width: 808,
    height: 3064,
    cells: stripCells(3),
  },
  strip4: {
    width: 808,
    height: 4050,
    cells: stripCells(4),
  },
  grid4: {
    width: 1554,
    height: 2034,
    cells: Array.from({ length: 4 }, (_, i) => ({
      x: STRIP_X + (i % 2) * (CELL_W + STRIP_GAP),
      y: STRIP_X + Math.floor(i / 2) * (CELL_H + STRIP_GAP),
      w: CELL_W,
      h: CELL_H,
    })),
  },
}

export function getLayoutSpec(id) {
  const spec = SPECS[id]
  if (!spec) throw new Error(`Unknown layout: ${id}`)
  return { id, ...spec, shots: spec.cells.length }
}

export const ZOOMS = [1, 2, 5]

// Centre-crops a source rect for digital zoom; zoom < 1 or invalid is treated as 1.
export function zoomRect(rect, zoom) {
  const safeZoom = Number.isFinite(zoom) && zoom > 1 ? zoom : 1
  if (safeZoom === 1 || !rect.sw || !rect.sh) return { ...rect }
  const sw = rect.sw / safeZoom
  const sh = rect.sh / safeZoom
  return {
    sx: rect.sx + (rect.sw - sw) / 2,
    sy: rect.sy + (rect.sh - sh) / 2,
    sw,
    sh,
  }
}

// Source crop that cover-fits a srcW x srcH camera frame into a dstW x dstH output.
export function coverRect(srcW, srcH, dstW, dstH) {
  if (!srcW || !srcH) return { sx: 0, sy: 0, sw: 0, sh: 0 }
  const dstAspect = dstW / dstH
  if (srcW / srcH > dstAspect) {
    const sw = srcH * dstAspect
    return { sx: (srcW - sw) / 2, sy: 0, sw, sh: srcH }
  }
  const sh = srcW / dstAspect
  return { sx: 0, sy: (srcH - sh) / 2, sw: srcW, sh }
}
