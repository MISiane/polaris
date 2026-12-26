import { clampStrength } from './presets.js'

// Look layers are authored against a 1080px-wide output; preview and canvas scale from this base.
const LAYER_BASE_W = 1080

// Blend modes supported by both CSS mix-blend-mode and canvas globalCompositeOperation.
export const BLEND_MODES = ['screen', 'multiply', 'overlay', 'soft-light']
export const GRAIN_TILE = 160

const pct = (value) => `${Number((value * 100).toFixed(3))}%`

// Same normalized layer definition, expressed as CSS for the live preview overlay.
export function radialLayerCss(layer) {
  const shape = `ellipse ${pct(layer.r[0])} ${pct(layer.r[1])} at ${pct(layer.at[0])} ${pct(layer.at[1])}`
  const stops = layer.stops.map(([pos, color]) => `${color} ${pct(pos)}`).join(', ')
  return `radial-gradient(${shape}, ${stops})`
}

// Grain tile size relative to the frame width, so preview and 1080px output grain match.
export function grainSizeCss() {
  return `${Number(((GRAIN_TILE / LAYER_BASE_W) * 100).toFixed(4))}cqw`
}

// Scanline sizes are authored in output pixels at 1080 width and scaled with the frame.
export function scanlineLayerCss(layer) {
  const unit = 100 / LAYER_BASE_W
  const line = `${Number((layer.thickness * unit).toFixed(4))}cqw`
  const period = `${Number((layer.period * unit).toFixed(4))}cqw`
  return `repeating-linear-gradient(to bottom, ${layer.color} 0 ${line}, transparent ${line} ${period})`
}

let grainTile = null

// Seeded grey noise tile around neutral 128 so overlay/soft-light blends leave brightness alone.
// Built once, lazily, and shared by the CSS preview (data URL) and the canvas pattern.
export function getGrainTile() {
  if (grainTile) return grainTile
  const canvas = document.createElement('canvas')
  canvas.width = GRAIN_TILE
  canvas.height = GRAIN_TILE
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(GRAIN_TILE, GRAIN_TILE)
  let seed = 0x9e3779b9
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    const v = Math.max(0, Math.min(255, Math.round(128 + (r - 0.5) * 150)))
    image.data[i] = v
    image.data[i + 1] = v
    image.data[i + 2] = v
    image.data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  grainTile = { canvas, url: canvas.toDataURL('image/png') }
  return grainTile
}

// Bakes the look's layers over an already graded canvas (preview uses the same definitions).
// `strength` fades every layer toward invisible; 1 is the authored look.
export function drawFilterLayers(ctx, layers, w, h, strength = 1) {
  const s = clampStrength(strength)
  if (!layers?.length || s <= 0) return
  for (const layer of layers) {
    ctx.save()
    ctx.globalCompositeOperation = layer.blend
    if (layer.type === 'radial') {
      ctx.globalAlpha = s
      ctx.translate(layer.at[0] * w, layer.at[1] * h)
      ctx.scale(layer.r[0] * w, layer.r[1] * h)
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      for (const [pos, color] of layer.stops) gradient.addColorStop(pos, color)
      ctx.fillStyle = gradient
      // Unit-space rect large enough to reach every canvas edge from any preset's centre/radius.
      ctx.fillRect(-4, -4, 9, 9)
    } else if (layer.type === 'grain') {
      ctx.globalAlpha = layer.opacity * s
      ctx.fillStyle = ctx.createPattern(getGrainTile().canvas, 'repeat')
      ctx.fillRect(0, 0, w, h)
    } else if (layer.type === 'scanlines') {
      ctx.globalAlpha = layer.opacity * s
      ctx.fillStyle = layer.color
      for (let y = 0; y < h; y += layer.period) {
        ctx.fillRect(0, y, w, Math.min(layer.thickness, h - y))
      }
    }
    ctx.restore()
  }
}
