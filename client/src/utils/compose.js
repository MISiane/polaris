import { formatFilmDate } from './date.js'
import { drawFilterLayers } from './filterLayers.js'
import { FRAME_COLOR, SHOT_H, SHOT_W, coverRect, getLayoutSpec, zoomRect } from './layouts.js'

export const NO_FILTER = { id: 'original', label: 'Original', grade: 'none', layers: [] }

// Draws the ungraded camera frame (mirror + zoom only), so a look can be applied or changed later.
export function captureRaw(video, { mirror = false, zoom = 1 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = SHOT_W
  canvas.height = SHOT_H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, SHOT_W, SHOT_H)

  const { sx, sy, sw, sh } = zoomRect(
    coverRect(video.videoWidth, video.videoHeight, SHOT_W, SHOT_H),
    zoom,
  )
  if (sw > 0 && sh > 0) {
    ctx.save()
    if (mirror) {
      ctx.translate(SHOT_W, 0)
      ctx.scale(-1, 1)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, SHOT_W, SHOT_H)
    ctx.restore()
  }
  return canvas
}

// Bakes a look (grade + frame-space layers) and the date stamp over a 1080x1440 shot.
export function applyLook(raw, { filter = NO_FILTER, stamp = true, date = new Date() } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = SHOT_W
  canvas.height = SHOT_H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.fillRect(0, 0, SHOT_W, SHOT_H)

  ctx.save()
  ctx.filter = filter.grade
  ctx.drawImage(raw, 0, 0)
  ctx.restore()

  // Light layers stay in frame space (not mirrored) and sit below the date stamp.
  drawFilterLayers(ctx, filter.layers, SHOT_W, SHOT_H)
  if (stamp) drawFilmDate(ctx, SHOT_W, SHOT_H, date)
  return canvas
}

// Applies the look to every raw shot, lays them out on the paper frame and encodes the JPEG.
export async function developPhoto({ raws, dates, filter, stamp, layoutId }) {
  const shots = raws.map((raw, i) =>
    applyLook(raw, { filter, stamp, date: dates?.[i] ?? new Date() }),
  )
  const canvas = composeLayout(shots, layoutId)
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

export function composeLayout(shots, layoutId) {
  const spec = getLayoutSpec(layoutId)
  const canvas = document.createElement('canvas')
  canvas.width = spec.width
  canvas.height = spec.height
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = FRAME_COLOR
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'

  spec.cells.forEach((cell, i) => {
    const shot = shots[i]
    if (shot) ctx.drawImage(shot, 0, 0, shot.width, shot.height, cell.x, cell.y, cell.w, cell.h)
  })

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
