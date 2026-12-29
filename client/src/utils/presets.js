// Look strength runs 0..1; anything unusable means full strength.
export function clampStrength(value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : 1
}

// Filter functions used by the preset grades and their neutral value.
const GRADE_IDENTITY = {
  grayscale: 0,
  sepia: 0,
  contrast: 1,
  brightness: 1,
  saturate: 1,
  'hue-rotate': 0,
  blur: 0,
}

// Scales a CSS/canvas filter string toward identity; strength 1 keeps it exactly as authored.
export function gradeAt(grade, strength = 1) {
  const s = clampStrength(strength)
  if (!grade || grade === 'none' || s <= 0) return 'none'
  if (s >= 1) return grade
  return grade.replace(/([a-z-]+)\(\s*(-?[\d.]+)(deg|px)?\s*\)/gi, (match, name, num, unit = '') => {
    const key = name.toLowerCase()
    const identity = GRADE_IDENTITY[key]
    if (identity == null) return match
    const value = identity + (Number(num) - identity) * s
    return `${key}(${Number(value.toFixed(4))}${unit})`
  })
}

// Each look has a CSS `grade` (used on the live <video> and on ctx.filter at capture)
// plus frame-space `layers` (washes, grain, vignette, scanlines) rendered by filterLayers.js.
export const FILTERS = [
  { id: 'original', label: 'Original', grade: 'none', layers: [] },
  {
    id: 'portra',
    label: 'Portra',
    grade: 'sepia(0.14) saturate(1.02) contrast(0.92) brightness(1.06) hue-rotate(-6deg)',
    layers: [
      {
        type: 'radial',
        at: [0.3, 0.1],
        r: [0.95, 0.95],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(255, 196, 150, 0.28)'],
          [1, 'rgba(255, 196, 150, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.08, blend: 'soft-light' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.86, 0.86],
        blend: 'multiply',
        stops: [
          [0.6, 'rgba(28, 18, 12, 0)'],
          [1, 'rgba(28, 18, 12, 0.22)'],
        ],
      },
    ],
  },
  {
    // Re-authored from the old Golden preset; the id stays so saved preferences still resolve.
    id: 'golden',
    label: 'Gold 200',
    grade: 'sepia(0.18) saturate(1.22) contrast(1.06) brightness(1.04) hue-rotate(-9deg)',
    layers: [
      {
        type: 'radial',
        at: [0.92, 0.02],
        r: [0.95, 0.95],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 178, 84, 0.6)'],
          [0.35, 'rgba(255, 170, 84, 0.2)'],
          [1, 'rgba(255, 170, 84, 0)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.2],
        r: [1, 1],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(255, 164, 86, 0.32)'],
          [1, 'rgba(255, 164, 86, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.14, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.82, 0.82],
        blend: 'multiply',
        stops: [
          [0.6, 'rgba(40, 20, 6, 0)'],
          [1, 'rgba(40, 20, 6, 0.3)'],
        ],
      },
    ],
  },
  {
    id: 'ektar',
    label: 'Ektar',
    grade: 'saturate(1.36) contrast(1.14) brightness(1.02)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.15],
        r: [0.9, 0.9],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(180, 210, 255, 0.2)'],
          [1, 'rgba(180, 210, 255, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.05, blend: 'soft-light' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.62, 'rgba(10, 18, 30, 0)'],
          [1, 'rgba(10, 18, 30, 0.22)'],
        ],
      },
    ],
  },
  {
    id: 'kodachrome',
    label: 'Kodachrome',
    grade: 'contrast(1.2) saturate(1.24) sepia(0.06) brightness(0.98) hue-rotate(-6deg)',
    layers: [
      {
        type: 'radial',
        at: [0.4, 0.1],
        r: [0.8, 0.8],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 190, 130, 0.2)'],
          [1, 'rgba(255, 190, 130, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.12, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.76, 0.76],
        blend: 'multiply',
        stops: [
          [0.5, 'rgba(6, 12, 28, 0)'],
          [1, 'rgba(6, 12, 28, 0.4)'],
        ],
      },
    ],
  },
  {
    id: 'ultramax',
    label: 'Ultramax',
    grade: 'saturate(1.28) contrast(1.08) brightness(1.04) hue-rotate(2deg)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.15],
        r: [0.85, 0.85],
        blend: 'screen',
        stops: [
          [0, 'rgba(190, 225, 255, 0.1)'],
          [1, 'rgba(190, 225, 255, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.2, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.6, 'rgba(14, 18, 22, 0)'],
          [1, 'rgba(14, 18, 22, 0.24)'],
        ],
      },
    ],
  },
  {
    // Wong Kar-wai green: deep emerald shadows, yellow-green skin, pale mint highlights.
    id: 'fallen',
    label: 'Fallen Angel',
    grade: 'sepia(0.12) saturate(1.12) contrast(1.1) brightness(0.98) hue-rotate(34deg) blur(0.3px)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.2, 1.2],
        blend: 'multiply',
        stops: [
          [0, 'rgba(104, 240, 128, 0.88)'],
          [1, 'rgba(104, 240, 128, 0.88)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.2, 1.2],
        blend: 'screen',
        stops: [
          [0, 'rgba(8, 82, 46, 0.5)'],
          [1, 'rgba(8, 82, 46, 0.5)'],
        ],
      },
      {
        type: 'radial',
        at: [0.15, 0.1],
        r: [0.9, 0.9],
        blend: 'screen',
        stops: [
          [0, 'rgba(120, 255, 175, 0.28)'],
          [1, 'rgba(120, 255, 175, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.26, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.88, 0.88],
        blend: 'multiply',
        stops: [
          [0.5, 'rgba(2, 22, 12, 0)'],
          [1, 'rgba(2, 22, 12, 0.52)'],
        ],
      },
    ],
  },
  {
    // The softer parking-lot take: milky lifted greens, low contrast, heavier grain.
    id: 'fallen-haze',
    label: 'Fallen Haze',
    grade: 'sepia(0.14) saturate(0.82) contrast(0.92) brightness(1.03) hue-rotate(32deg) blur(0.45px)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.2, 1.2],
        blend: 'multiply',
        stops: [
          [0, 'rgba(120, 240, 150, 0.8)'],
          [1, 'rgba(120, 240, 150, 0.8)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.2, 1.2],
        blend: 'screen',
        stops: [
          [0, 'rgba(18, 96, 64, 0.62)'],
          [1, 'rgba(18, 96, 64, 0.62)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.3],
        r: [0.85, 0.65],
        blend: 'screen',
        stops: [
          [0, 'rgba(140, 255, 190, 0.22)'],
          [1, 'rgba(140, 255, 190, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.34, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.85, 0.85],
        blend: 'multiply',
        stops: [
          [0.45, 'rgba(6, 30, 20, 0)'],
          [1, 'rgba(6, 30, 20, 0.5)'],
        ],
      },
    ],
  },
  {
    id: 'bw',
    label: 'B&W',
    grade: 'grayscale(1) contrast(1.12) brightness(1.03)',
    layers: [
      { type: 'grain', opacity: 0.12, blend: 'soft-light' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.78, 0.78],
        blend: 'multiply',
        stops: [
          [0.55, 'rgba(15, 14, 13, 0)'],
          [1, 'rgba(15, 14, 13, 0.4)'],
        ],
      },
    ],
  },
  {
    id: 'noir',
    label: 'Noir',
    grade: 'grayscale(1) contrast(1.34) brightness(0.97)',
    layers: [
      { type: 'grain', opacity: 0.24, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.74, 0.74],
        blend: 'multiply',
        stops: [
          [0.45, 'rgba(8, 8, 8, 0)'],
          [1, 'rgba(8, 8, 8, 0.62)'],
        ],
      },
    ],
  },
  {
    id: 'warm',
    label: 'Warm Film',
    grade: 'sepia(0.22) saturate(1.18) contrast(1.06) brightness(1.03) hue-rotate(-6deg)',
    layers: [
      {
        type: 'radial',
        at: [0.25, 0.15],
        r: [0.9, 0.9],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(255, 186, 120, 0.32)'],
          [1, 'rgba(255, 186, 120, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.13, blend: 'soft-light' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.62, 'rgba(30, 18, 10, 0)'],
          [1, 'rgba(30, 18, 10, 0.32)'],
        ],
      },
    ],
  },
  {
    id: 'faded',
    label: 'Faded',
    grade: 'contrast(0.84) saturate(0.74) brightness(1.09)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.05, 1.05],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(176, 164, 224, 0.34)'],
          [0.7, 'rgba(176, 164, 224, 0.18)'],
          [1, 'rgba(176, 164, 224, 0.08)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.4],
        r: [0.9, 0.9],
        blend: 'screen',
        stops: [
          [0, 'rgba(240, 232, 246, 0.18)'],
          [1, 'rgba(240, 232, 246, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.08, blend: 'soft-light' },
    ],
  },
  {
    id: 'vintage',
    label: 'Vintage',
    grade: 'sepia(0.5) contrast(0.95) saturate(0.82) brightness(1.03)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.35],
        r: [0.8, 0.8],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 226, 170, 0.2)'],
          [1, 'rgba(255, 226, 170, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.16, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.5, 'rgba(48, 28, 12, 0)'],
          [1, 'rgba(48, 28, 12, 0.52)'],
        ],
      },
    ],
  },
  {
    id: 'flash',
    label: 'Flash',
    grade: 'contrast(1.14) brightness(1.06) saturate(1.04)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.45],
        r: [0.56, 0.54],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 250, 240, 0.52)'],
          [0.5, 'rgba(255, 250, 240, 0.2)'],
          [1, 'rgba(255, 250, 240, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.09, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.75, 0.75],
        blend: 'multiply',
        stops: [
          [0.4, 'rgba(16, 14, 12, 0)'],
          [1, 'rgba(16, 14, 12, 0.58)'],
        ],
      },
    ],
  },
  {
    id: 'digicam',
    label: 'Digicam',
    grade: 'saturate(1.32) contrast(1.1) brightness(1.04) sepia(0.04)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.3],
        r: [0.62, 0.52],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 214, 160, 0.32)'],
          [1, 'rgba(255, 214, 160, 0)'],
        ],
      },
      {
        type: 'radial',
        at: [0.12, 0.95],
        r: [0.95, 0.95],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(96, 186, 205, 0.36)'],
          [0.55, 'rgba(96, 186, 205, 0.14)'],
          [1, 'rgba(96, 186, 205, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.2, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.55, 'rgba(20, 26, 30, 0)'],
          [1, 'rgba(20, 26, 30, 0.3)'],
        ],
      },
    ],
  },
  {
    id: 'y2k',
    label: 'Y2K',
    grade: 'brightness(1.12) contrast(1.12) saturate(1.24) hue-rotate(-10deg)',
    layers: [
      {
        type: 'radial',
        at: [0.95, 0.05],
        r: [1.05, 1.05],
        blend: 'screen',
        stops: [
          [0, 'rgba(160, 215, 255, 0.52)'],
          [0.45, 'rgba(160, 215, 255, 0.16)'],
          [1, 'rgba(160, 215, 255, 0)'],
        ],
      },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [1.1, 1.1],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(150, 200, 255, 0.26)'],
          [1, 'rgba(150, 200, 255, 0.12)'],
        ],
      },
      { type: 'grain', opacity: 0.07, blend: 'overlay' },
    ],
  },
  {
    id: 'glow',
    label: 'Soft Glow',
    grade: 'brightness(1.08) contrast(0.92) saturate(0.86) hue-rotate(-12deg)',
    layers: [
      {
        type: 'radial',
        at: [0.5, 0.4],
        r: [0.7, 0.62],
        blend: 'screen',
        stops: [
          [0, 'rgba(255, 188, 188, 0.44)'],
          [0.55, 'rgba(255, 196, 188, 0.17)'],
          [1, 'rgba(255, 200, 190, 0)'],
        ],
      },
      {
        type: 'radial',
        at: [0.2, 0.15],
        r: [0.9, 0.9],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(255, 214, 186, 0.36)'],
          [1, 'rgba(255, 214, 186, 0)'],
        ],
      },
      { type: 'grain', opacity: 0.06, blend: 'soft-light' },
    ],
  },
  {
    id: 'vhs',
    label: 'VHS',
    grade: 'blur(0.6px) contrast(0.9) saturate(0.85) brightness(1.03) hue-rotate(-18deg)',
    layers: [
      {
        type: 'radial',
        at: [0.15, 0.1],
        r: [1, 1],
        blend: 'soft-light',
        stops: [
          [0, 'rgba(150, 120, 210, 0.36)'],
          [0.6, 'rgba(150, 120, 210, 0.14)'],
          [1, 'rgba(150, 120, 210, 0)'],
        ],
      },
      {
        type: 'scanlines',
        period: 6,
        thickness: 2,
        color: 'rgba(10, 8, 20, 0.3)',
        blend: 'multiply',
        opacity: 0.6,
      },
      { type: 'grain', opacity: 0.16, blend: 'overlay' },
      {
        type: 'radial',
        at: [0.5, 0.5],
        r: [0.8, 0.8],
        blend: 'multiply',
        stops: [
          [0.5, 'rgba(10, 8, 20, 0)'],
          [1, 'rgba(10, 8, 20, 0.44)'],
        ],
      },
    ],
  },
]
