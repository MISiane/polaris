export const LAYOUTS = [
  { id: 'single', label: 'Single', shots: 1 },
  { id: 'polaroid', label: 'Polaroid', shots: 1 },
  { id: 'strip3', label: 'Strip 3', shots: 3 },
  { id: 'strip4', label: 'Strip 4', shots: 4 },
  { id: 'grid4', label: 'Grid 4', shots: 4 },
]

const STRIP = { w: 720, h: 480, gap: 20, side: 44, top: 44, footer: 120 }
const GRID = { w: 720, h: 1080, gap: 26, side: 44, top: 44, footer: 132 }

function stripCells(count) {
  return Array.from({ length: count }, (_, i) => ({
    x: STRIP.side,
    y: STRIP.top + i * (STRIP.h + STRIP.gap),
    w: STRIP.w,
    h: STRIP.h,
  }))
}

function stripSpec(count, shotW, shotH) {
  return {
    shotW,
    shotH,
    width: STRIP.side * 2 + STRIP.w,
    height: STRIP.top + count * STRIP.h + (count - 1) * STRIP.gap + STRIP.footer,
    cells: stripCells(count),
  }
}

// Each layout has its own shot aspect (strips are 3:2 landscape, Grid 4 is 2:3 portrait)
// and a blank footer band below the cells where the title is drawn.
const SPECS = {
  single: {
    shotW: 1080,
    shotH: 1440,
    width: 1176,
    height: 48 + 1440 + 120,
    cells: [{ x: 48, y: 48, w: 1080, h: 1440 }],
  },
  polaroid: {
    shotW: 1080,
    shotH: 1440,
    width: 1208,
    height: 1744,
    cells: [{ x: 64, y: 64, w: 1080, h: 1440 }],
  },
  strip3: stripSpec(3, 1440, 960),
  strip4: stripSpec(4, 1440, 960),
  grid4: {
    shotW: 960,
    shotH: 1440,
    width: GRID.side * 2 + GRID.w * 2 + GRID.gap,
    height: GRID.top + GRID.h * 2 + GRID.gap + GRID.footer,
    cells: Array.from({ length: 4 }, (_, i) => ({
      x: GRID.side + (i % 2) * (GRID.w + GRID.gap),
      y: GRID.top + Math.floor(i / 2) * (GRID.h + GRID.gap),
      w: GRID.w,
      h: GRID.h,
    })),
  },
}

export function getLayoutSpec(id) {
  const spec = SPECS[id]
  if (!spec) throw new Error(`Unknown layout: ${id}`)
  return { id, ...spec, shots: spec.cells.length }
}

// Blank area under the lowest photo cell, reserved for the optional title.
export function titleBand(spec) {
  const top = Math.max(...spec.cells.map((cell) => cell.y + cell.h))
  return { top, height: spec.height - top }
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
