import { STAMP_HEIGHT, STAMP_PAD, dateStampArt, formatFilmDate } from './date.js'
import { drawFilterLayers } from './filterLayers.js'
import { gradeAt } from './presets.js'
import {
  coverRect,
  getLayoutSpec,
  titleBand,
  zoomRect,
} from './layouts.js'
import { DEFAULT_THEME_ID, TITLE_MAX, fontCanvas, getTheme, getTitleFont } from './themes.js'

export const NO_FILTER = { id: 'original', label: 'Original', grade: 'none', layers: [] }

// Draws the ungraded camera frame (mirror + zoom only) at the layout's shot size,
// so a look can be applied or changed later.
export function captureRaw(video, { mirror = false, zoom = 1, width = 1080, height = 1440 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, width, height)

  const { sx, sy, sw, sh } = zoomRect(
    coverRect(video.videoWidth, video.videoHeight, width, height),
    zoom,
  )
  if (sw > 0 && sh > 0) {
    ctx.save()
    if (mirror) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height)
    ctx.restore()
  }
  return canvas
}

// Bakes a look (grade + frame-space layers, faded by `strength`) and the date stamp over a raw shot.
export function applyLook(
  raw,
  { filter = NO_FILTER, stamp = true, date = new Date(), strength = 1 } = {},
) {
  const width = raw.width
  const height = raw.height
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.filter = gradeAt(filter.grade, strength)
  ctx.drawImage(raw, 0, 0)
  ctx.restore()

  // Light layers stay in frame space (not mirrored) and sit below the date stamp.
  drawFilterLayers(ctx, filter.layers, width, height, strength)
  if (stamp) drawFilmDate(ctx, width, height, date)
  return canvas
}

// Applies the look to every raw shot, lays them out on the themed frame with an optional
// title below, and encodes the JPEG.
export async function developPhoto({
  raws,
  dates,
  filter,
  filterStrength = 1,
  stamp,
  layoutId,
  themeId = DEFAULT_THEME_ID,
  title = '',
  titleFont = null,
}) {
  const shots = raws.map((raw, i) =>
    applyLook(raw, {
      filter,
      stamp,
      date: dates?.[i] ?? new Date(),
      strength: filterStrength,
    }),
  )
  const canvas = composeLayout(shots, layoutId, { themeId, title, titleFont })
  const blob = await canvasToBlob(canvas)
  return { canvas, blob }
}

// Scaled dimensions of the ungraded preview for one raw shot (shared with the retake picker).
export function thumbSize(raw, max = 96) {
  const scale = max / Math.max(raw.width, raw.height)
  return {
    width: Math.max(1, Math.round(raw.width * scale)),
    height: Math.max(1, Math.round(raw.height * scale)),
  }
}

// Small ungraded preview of one raw shot for the retake picker on the Result screen.
export function rawThumb(raw, max = 96) {
  const { width, height } = thumbSize(raw, max)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(raw, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.72)
}

function drawFilmDate(ctx, w, h, date) {
  const art = dateStampArt(formatFilmDate(date))
  if (!art.width) return
  const height = Math.round(h * STAMP_HEIGHT)
  const scale = height / art.height
  const pad = Math.round(w * STAMP_PAD)
  const left = w - pad - art.width * scale
  const top = h - pad - height

  ctx.save()
  ctx.fillStyle = 'rgba(246, 235, 212, 0.95)'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = Math.round(height * 0.16)
  ctx.shadowOffsetY = Math.max(1, Math.round(height * 0.025))
  ctx.beginPath()
  for (const points of art.polygons) {
    points.forEach(([px, py], i) => {
      const x = left + px * scale
      const y = top + py * scale
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
  }
  ctx.fill()
  ctx.restore()
}

function paintFrame(ctx, w, h, theme) {
  if (theme.from === theme.to) {
    ctx.fillStyle = theme.from
  } else {
    const gradient = ctx.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, theme.from)
    gradient.addColorStop(1, theme.to)
    ctx.fillStyle = gradient
  }
  ctx.fillRect(0, 0, w, h)
}

function drawTitle(ctx, spec, theme, title, fontId) {
  const text = title.trim()
  if (!text) return
  const band = titleBand(spec)
  const font = getTitleFont(fontId, theme)
  const label = font.upper ? text.toUpperCase() : text
  const maxWidth = spec.width * 0.86
  const maxSize = Math.round(Math.min(spec.width * 0.075, band.height * 0.5))
  const spacingFor = (size) => Math.round(size * font.spacing)
  // Older WebViews ignore canvas letterSpacing; skip both the spacing and its centering nudge there.
  const supportsSpacing = typeof ctx.letterSpacing === 'string'
  const setFont = (value) => {
    ctx.font = fontCanvas(font, value)
    if (supportsSpacing) ctx.letterSpacing = `${spacingFor(value)}px`
  }

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.ink
  let size = Math.max(16, maxSize)
  for (; size > 14; size -= 2) {
    setFont(size)
    if (ctx.measureText(label).width <= maxWidth) break
  }
  setFont(size)
  // Letter spacing also trails the last glyph; nudge right to keep the word optically centred.
  const nudge = supportsSpacing ? spacingFor(size) / 2 : 0
  ctx.fillText(label, spec.width / 2 + nudge, band.top + band.height / 2 + size * 0.04)
  ctx.restore()
}

export function composeLayout(
  shots,
  layoutId,
  { themeId = DEFAULT_THEME_ID, title = '', titleFont = null } = {},
) {
  const spec = getLayoutSpec(layoutId)
  const theme = getTheme(themeId)
  const canvas = document.createElement('canvas')
  canvas.width = spec.width
  canvas.height = spec.height
  const ctx = canvas.getContext('2d')

  paintFrame(ctx, canvas.width, canvas.height, theme)
  ctx.imageSmoothingQuality = 'high'

  spec.cells.forEach((cell, i) => {
    const shot = shots[i]
    if (shot) ctx.drawImage(shot, 0, 0, shot.width, shot.height, cell.x, cell.y, cell.w, cell.h)
  })
  drawTitle(ctx, spec, theme, String(title).slice(0, TITLE_MAX), titleFont)

  return canvas
}

export function canvasToBlob(canvas, quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the photo'))),
      'image/jpeg',
      quality,
    )
  })
}
