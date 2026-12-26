import { formatFilmDate } from './date.js'
import { drawFilterLayers } from './filterLayers.js'
import {
  coverRect,
  getLayoutSpec,
  titleBand,
  zoomRect,
} from './layouts.js'
import { DEFAULT_THEME_ID, TITLE_MAX, getTheme } from './themes.js'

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

// Bakes a look (grade + frame-space layers) and the date stamp over a raw shot.
export function applyLook(raw, { filter = NO_FILTER, stamp = true, date = new Date() } = {}) {
  const width = raw.width
  const height = raw.height
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.filter = filter.grade
  ctx.drawImage(raw, 0, 0)
  ctx.restore()

  // Light layers stay in frame space (not mirrored) and sit below the date stamp.
  drawFilterLayers(ctx, filter.layers, width, height)
  if (stamp) drawFilmDate(ctx, width, height, date)
  return canvas
}

// Applies the look to every raw shot, lays them out on the themed frame with an optional
// title below, and encodes the JPEG.
export async function developPhoto({
  raws,
  dates,
  filter,
  stamp,
  layoutId,
  themeId = DEFAULT_THEME_ID,
  title = '',
}) {
  const shots = raws.map((raw, i) =>
    applyLook(raw, { filter, stamp, date: dates?.[i] ?? new Date() }),
  )
  const canvas = composeLayout(shots, layoutId, { themeId, title })
  const blob = await canvasToBlob(canvas)
  return { canvas, blob }
}

function drawFilmDate(ctx, w, h, date) {
  const text = formatFilmDate(date)
  const size = Math.round(h * 0.044)
  const pad = Math.round(w * 0.045)
  ctx.save()
  ctx.font = `700 ${size}px "Courier New", Courier, monospace`
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(246, 235, 212, 0.95)'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = Math.round(size * 0.16)
  ctx.shadowOffsetY = 1
  ctx.fillText(text, w - pad, h - pad)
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

function drawTitle(ctx, spec, theme, title) {
  const text = title.trim()
  if (!text) return
  const band = titleBand(spec)
  const display = theme.style === 'display'
  const label = display ? text.toUpperCase() : text
  const maxWidth = spec.width * 0.86
  const maxSize = Math.round(Math.min(spec.width * 0.075, band.height * 0.5))
  const spacingFor = (size) => (display ? Math.round(size * 0.07) : 0)

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.ink
  let size = Math.max(16, maxSize)
  for (; size > 14; size -= 2) {
    ctx.font = display
      ? `800 ${size}px "Avenir Next", "Segoe UI", system-ui, sans-serif`
      : `italic 600 ${size}px "Iowan Old Style", "Palatino Linotype", Georgia, serif`
    ctx.letterSpacing = `${spacingFor(size)}px`
    if (ctx.measureText(label).width <= maxWidth) break
  }
  // Letter spacing also trails the last glyph; nudge right to keep the word optically centred.
  ctx.fillText(label, spec.width / 2 + spacingFor(size) / 2, band.top + band.height / 2 + size * 0.04)
  ctx.restore()
}

export function composeLayout(shots, layoutId, { themeId = DEFAULT_THEME_ID, title = '' } = {}) {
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
  drawTitle(ctx, spec, theme, String(title).slice(0, TITLE_MAX))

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
