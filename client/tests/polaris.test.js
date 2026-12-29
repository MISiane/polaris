import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAYOUTS,
  ZOOMS,
  coverRect,
  getLayoutSpec,
  titleBand,
  zoomRect,
} from '../src/utils/layouts.js'
import {
  STAMP_HEIGHT,
  STAMP_PAD,
  dateStampArt,
  formatFilmDate,
  msUntilNextMidnight,
  photoFilename,
} from '../src/utils/date.js'
import {
  BLEND_MODES,
  grainSizeCss,
  radialLayerCss,
  scanlineLayerCss,
} from '../src/utils/filterLayers.js'
import { FILTERS, clampStrength, gradeAt } from '../src/utils/presets.js'
import {
  DEFAULT_THEME_ID,
  FONTS,
  THEMES,
  TITLE_MAX,
  fontCanvas,
  getTheme,
  getTitleFont,
} from '../src/utils/themes.js'
import { DEFAULT_PREFS, TIMER_OPTIONS, loadPrefs, sanitizePrefs, savePrefs } from '../src/utils/prefs.js'
import { thumbSize } from '../src/utils/compose.js'
import { backAction, backOutcome } from '../src/utils/backAction.js'

const SINGLE = getLayoutSpec('single')
const STRIP = getLayoutSpec('strip3')
const GRID = getLayoutSpec('grid4')

test('every layout has the right number of in-bounds, non-overlapping cells', () => {
  for (const layout of LAYOUTS) {
    const spec = getLayoutSpec(layout.id)
    assert.equal(spec.cells.length, layout.shots, `${layout.id} shot count`)
    assert.equal(spec.shots, layout.shots, `${layout.id} spec.shots`)
    for (const cell of spec.cells) {
      assert.ok(cell.x >= 0 && cell.y >= 0, `${layout.id} cell starts in bounds`)
      assert.ok(cell.x + cell.w <= spec.width, `${layout.id} cell fits width`)
      assert.ok(cell.y + cell.h <= spec.height, `${layout.id} cell fits height`)
    }
    for (let i = 0; i < spec.cells.length; i += 1) {
      for (let j = i + 1; j < spec.cells.length; j += 1) {
        const a = spec.cells[i]
        const b = spec.cells[j]
        const overlap =
          a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        assert.equal(overlap, false, `${layout.id} cells ${i} and ${j} overlap`)
      }
    }
  }
  assert.throws(() => getLayoutSpec('nope'))
})

test('every layout shoots at its cell aspect, with a footer band reserved for the title', () => {
  for (const layout of LAYOUTS) {
    const spec = getLayoutSpec(layout.id)
    assert.ok(spec.shotW > 0 && spec.shotH > 0, `${layout.id} shot size`)
    for (const cell of spec.cells) {
      // Cells must match the captured shot aspect so no photo is squashed when laid out.
      assert.ok(Math.abs(cell.w / cell.h - spec.shotW / spec.shotH) < 1e-9, `${layout.id} cell aspect`)
    }
    const band = titleBand(spec)
    assert.ok(band.top >= Math.max(...spec.cells.map((c) => c.y + c.h)), `${layout.id} band below cells`)
    assert.ok(band.height >= 100 && band.top + band.height === spec.height, `${layout.id} footer band`)
    assert.ok(
      Math.min(spec.width * 0.075, band.height * 0.5) >= 24,
      `${layout.id} title band fits a readable title`,
    )
  }
  // Strips use landscape shots, Single/Polaroid and Grid 4 use portrait shots.
  assert.ok(STRIP.shotW > STRIP.shotH && getLayoutSpec('strip4').shotW > getLayoutSpec('strip4').shotH)
  assert.ok(GRID.shotW < GRID.shotH && SINGLE.shotW < SINGLE.shotH)
})

test('coverRect crops the source to the target aspect without distortion', () => {
  for (const spec of [SINGLE, STRIP, GRID]) {
    const aspect = spec.shotW / spec.shotH
    const landscape = coverRect(1920, 1080, spec.shotW, spec.shotH)
    assert.ok(Math.abs(landscape.sw / landscape.sh - aspect) < 1e-9, `${spec.id} landscape aspect`)
    assert.equal(landscape.sh, 1080)
    assert.ok(landscape.sx > 0 && landscape.sy === 0)

    const portrait = coverRect(1080, 1920, spec.shotW, spec.shotH)
    assert.ok(Math.abs(portrait.sw / portrait.sh - aspect) < 1e-9, `${spec.id} portrait aspect`)
    assert.equal(portrait.sw, 1080)
    assert.ok(portrait.sy > 0 && portrait.sx === 0)
  }
  assert.deepEqual(coverRect(0, 0, 1, 1), { sx: 0, sy: 0, sw: 0, sh: 0 })
})

test('themes are well formed and unknown ids fall back to the default', () => {
  assert.equal(DEFAULT_THEME_ID, 'paper')
  assert.equal(THEMES.length, 8)
  assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length)
  assert.equal(new Set(THEMES.map((theme) => theme.label)).size, THEMES.length)
  for (const theme of THEMES) {
    assert.ok(theme.id && theme.label, 'theme basics')
    for (const key of ['from', 'to', 'ink']) {
      assert.match(theme[key], /^#[0-9a-f]{6}$/i, `${theme.id} ${key} hex colour`)
    }
    assert.ok(['serif', 'display'].includes(theme.style), `${theme.id} title style`)
  }
  assert.equal(getTheme('missing').id, DEFAULT_THEME_ID)
  assert.equal(getTheme('noir').id, 'noir')
  assert.equal(TITLE_MAX, 32)
})

test('title fonts are well formed and fall back to the theme style until one is picked', () => {
  assert.deepEqual(FONTS.map((font) => font.id), ['classic', 'bold', 'type', 'script'])
  assert.equal(new Set(FONTS.map((font) => font.label)).size, FONTS.length)
  for (const font of FONTS) {
    assert.ok(font.label, `${font.id} label`)
    assert.ok(font.family.length > 0, `${font.id} family`)
    assert.ok(font.weight >= 400 && font.weight <= 900, `${font.id} weight`)
    assert.equal(typeof font.italic, 'boolean', `${font.id} italic flag`)
    assert.equal(typeof font.upper, 'boolean', `${font.id} upper flag`)
    assert.ok(font.spacing >= 0 && font.spacing < 0.2, `${font.id} spacing`)
    const css = fontCanvas(font, 40)
    assert.ok(css.includes('40px') && css.includes(font.family), `${font.id} canvas font`)
    assert.equal(css.startsWith('italic'), font.italic, `${font.id} italic prefix`)
  }
  // Serif themes default to Classic, display themes to Bold; an explicit pick overrides either.
  for (const theme of THEMES) {
    const expected = theme.style === 'display' ? 'bold' : 'classic'
    assert.equal(getTitleFont(null, theme).id, expected, `${theme.id} default font`)
    assert.equal(getTitleFont('nope', theme).id, expected, `${theme.id} unknown font`)
    assert.equal(getTitleFont('script', theme).id, 'script', `${theme.id} explicit font`)
  }
  assert.equal(getTitleFont(null, null).id, 'classic')
  assert.equal(getTitleFont('type', undefined).id, 'type')
})

test('film date and filename formatting', () => {
  const date = new Date(2026, 11, 25, 9, 5, 7)
  assert.equal(formatFilmDate(date), "'26 12 25")
  assert.equal(photoFilename(date), 'polaris-20261225-090507.jpg')
})

test('the viewfinder date rolls over at the next local midnight', () => {
  const cases = [
    new Date(2026, 11, 26, 12, 0, 0),
    new Date(2026, 11, 31, 23, 59, 59, 500),
    new Date(2026, 0, 31, 23, 59),
    new Date(2028, 1, 28, 23, 0),
  ]
  for (const now of cases) {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const delay = msUntilNextMidnight(now)
    assert.equal(delay, next.getTime() - now.getTime(), `${now.toISOString()} delay`)
    assert.ok(delay > 0 && delay <= 25 * 60 * 60 * 1000)
    assert.equal(formatFilmDate(new Date(now.getTime() + delay)), formatFilmDate(next))
  }
  const newYear = new Date(2026, 11, 31, 23, 59, 59, 999)
  assert.equal(formatFilmDate(new Date(newYear.getTime() + msUntilNextMidnight(newYear))), "'27 01 01")
})

test('film date imprint is drawn as seven-segment digits', () => {
  assert.ok(STAMP_HEIGHT > 0 && STAMP_HEIGHT < 0.08)
  assert.ok(STAMP_PAD > 0 && STAMP_PAD < 0.1)

  // Each digit lights the right number of segments (1 has two, 8 has all seven).
  const counts = Object.fromEntries(
    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => [
      digit,
      dateStampArt(digit).polygons.length,
    ]),
  )
  assert.deepEqual(counts, { 0: 6, 1: 2, 2: 5, 3: 5, 4: 4, 5: 5, 6: 6, 7: 3, 8: 7, 9: 6 })

  const art = dateStampArt(formatFilmDate(new Date(2026, 11, 25)))
  assert.equal(art.height, 100)
  // Apostrophe + six digits + two spaces: 22 + 6×68 + 2×34.
  assert.equal(art.width, 22 + 68 * 6 + 34 * 2)
  assert.equal(art.polygons.length, 1 + 5 + 6 + 2 + 5 + 5 + 5)
  for (const points of art.polygons) {
    assert.ok(points.length === 4 || points.length === 6, 'hexagon segment or the tick')
    for (const [x, y] of points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), 'finite point')
      assert.ok(x >= 0 && x <= art.width, 'x in bounds')
      assert.ok(y >= 0 && y <= art.height, 'y in bounds')
    }
  }

  // Spaces and the curly apostrophe are handled; unknown characters draw nothing.
  const spaced = dateStampArt('1 1')
  assert.equal(spaced.polygons.length, dateStampArt('11').polygons.length)
  assert.equal(spaced.width - dateStampArt('11').width, 34)
  assert.equal(dateStampArt('’').polygons.length, 1)
  assert.deepEqual(dateStampArt('abc'), { width: 0, height: 100, polygons: [] })
  assert.deepEqual(dateStampArt(''), { width: 0, height: 100, polygons: [] })
})

test('zoomRect centre-crops the source for 1x, 2x and 5x', () => {
  assert.deepEqual(ZOOMS, [1, 2, 5])
  const base = coverRect(1920, 1080, SINGLE.shotW, SINGLE.shotH)
  assert.deepEqual(zoomRect(base, 1), base)

  for (const spec of [SINGLE, STRIP, GRID]) {
    const rect = coverRect(1920, 1080, spec.shotW, spec.shotH)
    assert.deepEqual(zoomRect(rect, 1), rect)
    for (const z of [2, 5]) {
      const zoomed = zoomRect(rect, z)
      assert.ok(Math.abs(zoomed.sw - rect.sw / z) < 1e-9, `${spec.id} ${z}x width`)
      assert.ok(Math.abs(zoomed.sh - rect.sh / z) < 1e-9, `${spec.id} ${z}x height`)
      assert.ok(
        Math.abs(zoomed.sx + zoomed.sw / 2 - (rect.sx + rect.sw / 2)) < 1e-9,
        `${spec.id} ${z}x stays centred horizontally`,
      )
      assert.ok(
        Math.abs(zoomed.sy + zoomed.sh / 2 - (rect.sy + rect.sh / 2)) < 1e-9,
        `${spec.id} ${z}x stays centred vertically`,
      )
      assert.ok(
        Math.abs(zoomed.sw / zoomed.sh - spec.shotW / spec.shotH) < 1e-9,
        `${spec.id} ${z}x keeps shot aspect`,
      )
      assert.ok(zoomed.sx >= rect.sx && zoomed.sy >= rect.sy)
      assert.ok(zoomed.sx + zoomed.sw <= rect.sx + rect.sw + 1e-9)
      assert.ok(zoomed.sy + zoomed.sh <= rect.sy + rect.sh + 1e-9)
    }
  }

  for (const bad of [0, -2, NaN, undefined, '2']) {
    assert.deepEqual(zoomRect(base, bad), base)
  }
  const empty = { sx: 0, sy: 0, sw: 0, sh: 0 }
  assert.deepEqual(zoomRect(empty, 2), empty)
})

test('eighteen filter looks are well formed and original is unfiltered', () => {
  assert.equal(FILTERS.length, 18)
  assert.equal(FILTERS[0].id, 'original')
  // Saved preferences from before the Gold 200 rename still resolve to that look.
  assert.equal(FILTERS.find((filter) => filter.id === 'golden')?.label, 'Gold 200')
  assert.equal(FILTERS[0].grade, 'none')
  assert.deepEqual(FILTERS[0].layers, [])
  assert.equal(new Set(FILTERS.map((filter) => filter.id)).size, FILTERS.length)
  assert.equal(new Set(FILTERS.map((filter) => filter.label)).size, FILTERS.length)

  for (const filter of FILTERS) {
    assert.ok(filter.id && filter.label && filter.grade, `${filter.id} basics`)
    assert.ok(Array.isArray(filter.layers), `${filter.id} layers array`)
    if (filter.id !== 'original') assert.ok(filter.layers.length > 0, `${filter.id} has layers`)

    for (const layer of filter.layers) {
      assert.ok(['radial', 'grain', 'scanlines'].includes(layer.type), `${filter.id} layer type`)
      assert.ok(BLEND_MODES.includes(layer.blend), `${filter.id} blend`)

      if (layer.type === 'radial') {
        assert.equal(layer.at.length, 2, `${filter.id} radial centre`)
        assert.equal(layer.r.length, 2, `${filter.id} radial radii`)
        for (const v of layer.at) assert.ok(v >= 0 && v <= 1, `${filter.id} radial centre in frame`)
        for (const v of layer.r) assert.ok(v > 0 && v <= 1.2, `${filter.id} radial radius sane`)
        assert.ok(layer.stops.length >= 2, `${filter.id} radial stops`)
        let last = -1
        for (const [pos, color] of layer.stops) {
          assert.ok(pos > last && pos <= 1, `${filter.id} stops ascend within 0..1`)
          assert.match(color, /^rgba\(\d+, \d+, \d+, [\d.]+\)$/, `${filter.id} stop colour`)
          last = pos
        }
      } else {
        assert.ok(layer.opacity > 0 && layer.opacity <= 1, `${filter.id} opacity`)
      }

      if (layer.type === 'scanlines') {
        assert.ok(layer.thickness > 0 && layer.thickness < layer.period, `${filter.id} scanlines`)
        assert.match(layer.color, /^rgba\(/, `${filter.id} scanline colour`)
      }
    }
  }
})

test('look strength scales grades toward identity for preview and canvas alike', () => {
  assert.equal(clampStrength(0), 0)
  assert.equal(clampStrength(1), 1)
  assert.equal(clampStrength(0.35), 0.35)
  assert.equal(clampStrength(-0.5), 0)
  assert.equal(clampStrength(2), 1)
  for (const bad of [undefined, null, NaN, Infinity, '0.5', {}]) {
    assert.equal(clampStrength(bad), 1)
  }

  // Full strength keeps every authored grade untouched; zero strength is no grade at all.
  for (const filter of FILTERS) {
    assert.equal(gradeAt(filter.grade, 1), filter.grade, `${filter.id} full`)
    assert.equal(gradeAt(filter.grade, undefined), filter.grade, `${filter.id} default`)
    assert.equal(gradeAt(filter.grade, 0), 'none', `${filter.id} off`)
    assert.equal(gradeAt(filter.grade, -3), 'none', `${filter.id} clamped off`)
  }
  assert.equal(gradeAt('none', 0.5), 'none')
  assert.equal(gradeAt('', 0.5), 'none')

  // Half strength moves each function halfway to its identity value, keeping the unit.
  assert.equal(
    gradeAt('sepia(0.5) contrast(0.95) saturate(0.82) brightness(1.03)', 0.5),
    'sepia(0.25) contrast(0.975) saturate(0.91) brightness(1.015)',
  )
  assert.equal(
    gradeAt('grayscale(1) contrast(1.12) brightness(1.03)', 0.5),
    'grayscale(0.5) contrast(1.06) brightness(1.015)',
  )
  assert.equal(
    gradeAt('sepia(0.22) saturate(1.18) contrast(1.06) brightness(1.03) hue-rotate(-6deg)', 0.5),
    'sepia(0.11) saturate(1.09) contrast(1.03) brightness(1.015) hue-rotate(-3deg)',
  )
  assert.equal(gradeAt('blur(0.6px) contrast(0.9)', 0.5), 'blur(0.3px) contrast(0.95)')
  // Every preset function is handled: at 50% no authored value survives unchanged unless it is neutral.
  for (const filter of FILTERS.filter((f) => f.id !== 'original')) {
    const half = gradeAt(filter.grade, 0.5)
    assert.notEqual(half, filter.grade, `${filter.id} half differs`)
    assert.match(half, /^[a-z-]+\(-?[\d.]+(?:deg|px)?\)( [a-z-]+\(-?[\d.]+(?:deg|px)?\))*$/, `${filter.id} half syntax`)
  }
  assert.equal(gradeAt('unknown(0.5) sepia(1)', 0.5), 'unknown(0.5) sepia(0.5)')
})

test('look strength preference defaults to full and clamps stored values', () => {
  assert.equal(DEFAULT_PREFS.filterStrength, 1)
  assert.equal(sanitizePrefs({}).filterStrength, 1)
  assert.equal(sanitizePrefs({ filterStrength: 0 }).filterStrength, 0)
  assert.equal(sanitizePrefs({ filterStrength: 0.42 }).filterStrength, 0.42)
  assert.equal(sanitizePrefs({ filterStrength: 1.4 }).filterStrength, 1)
  assert.equal(sanitizePrefs({ filterStrength: -0.2 }).filterStrength, 0)
  for (const bad of ['0.5', null, NaN, Infinity, true]) {
    assert.equal(sanitizePrefs({ filterStrength: bad }).filterStrength, 1)
  }
})

test('filter layers express the same geometry as CSS for the live preview', () => {
  assert.equal(
    radialLayerCss({
      at: [0.5, 0.25],
      r: [0.75, 0.5],
      stops: [
        [0, 'rgba(1, 2, 3, 0.4)'],
        [1, 'rgba(1, 2, 3, 0)'],
      ],
    }),
    'radial-gradient(ellipse 75% 50% at 50% 25%, rgba(1, 2, 3, 0.4) 0%, rgba(1, 2, 3, 0) 100%)',
  )
  assert.equal(grainSizeCss(), '14.8148cqw')
  assert.equal(
    scanlineLayerCss({ type: 'scanlines', period: 6, thickness: 2, color: 'rgba(10, 8, 20, 0.3)' }),
    'repeating-linear-gradient(to bottom, rgba(10, 8, 20, 0.3) 0 0.1852cqw, transparent 0.1852cqw 0.5556cqw)',
  )
})

test('preferences sanitize stored junk and survive blocked storage', () => {
  assert.deepEqual(sanitizePrefs(null), DEFAULT_PREFS)
  assert.deepEqual(sanitizePrefs('nope'), DEFAULT_PREFS)
  assert.deepEqual(sanitizePrefs([]), DEFAULT_PREFS)
  assert.deepEqual(sanitizePrefs({ sound: false, extra: 1 }), { ...DEFAULT_PREFS, sound: false })
  assert.deepEqual(
    sanitizePrefs({ sound: 'no', haptics: 0, layoutId: 7, filterId: {}, stamp: 'yes' }),
    DEFAULT_PREFS,
  )
  assert.deepEqual(sanitizePrefs({ layoutId: 'nope', filterId: 'nope' }), DEFAULT_PREFS)
  // A look removed in M4 (Cool) falls back to Original; new looks are accepted.
  assert.equal(sanitizePrefs({ filterId: 'cool' }).filterId, 'original')
  assert.equal(sanitizePrefs({ filterId: 'flash' }).filterId, 'flash')
  assert.deepEqual(sanitizePrefs({ layoutId: 'strip3', filterId: 'vintage', stamp: false }), {
    ...DEFAULT_PREFS,
    layoutId: 'strip3',
    filterId: 'vintage',
    stamp: false,
  })

  // Grid toggle and countdown timer: only booleans / offered timer values are kept.
  assert.deepEqual(TIMER_OPTIONS, [0, 3, 5, 10])
  assert.equal(DEFAULT_PREFS.grid, false)
  assert.equal(DEFAULT_PREFS.timer, 3)
  assert.deepEqual(sanitizePrefs({ grid: 'on', timer: 7 }), DEFAULT_PREFS)
  assert.deepEqual(sanitizePrefs({ grid: true, timer: 0 }), { ...DEFAULT_PREFS, grid: true, timer: 0 })
  assert.equal(sanitizePrefs({ timer: 10 }).timer, 10)
  assert.equal(sanitizePrefs({ timer: '5' }).timer, 3)

  // Theme id: only known themes are kept, anything else falls back to the default.
  assert.equal(DEFAULT_PREFS.themeId, DEFAULT_THEME_ID)
  assert.equal(sanitizePrefs({ themeId: 'noir' }).themeId, 'noir')
  assert.equal(sanitizePrefs({ themeId: 'sunset' }).themeId, 'sunset')
  assert.equal(sanitizePrefs({ themeId: 'mint' }).themeId, 'mint')
  assert.equal(sanitizePrefs({ themeId: 'neon' }).themeId, DEFAULT_THEME_ID)
  assert.equal(sanitizePrefs({ themeId: 7 }).themeId, DEFAULT_THEME_ID)

  const store = new Map()
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
  savePrefs(
    {
      sound: false,
      haptics: false,
      layoutId: 'grid4',
      filterId: 'bw',
      filterStrength: 0.6,
      stamp: false,
      grid: true,
      timer: 5,
      themeId: 'noir',
      junk: true,
    },
    storage,
  )
  assert.deepEqual(loadPrefs(storage), {
    sound: false,
    haptics: false,
    layoutId: 'grid4',
    filterId: 'bw',
    filterStrength: 0.6,
    stamp: false,
    grid: true,
    timer: 5,
    themeId: 'noir',
  })
  assert.equal(JSON.parse(store.values().next().value).junk, undefined, 'unknown keys not stored')
  assert.deepEqual(loadPrefs({ getItem: () => '{broken' }), DEFAULT_PREFS)

  // Prefs saved before layout/filter/stamp were remembered still load with defaults for the new keys.
  const old = new Map([['polaris:prefs:v1', '{"sound":false,"haptics":true}']])
  assert.deepEqual(loadPrefs({ getItem: (key) => old.get(key) ?? null }), {
    ...DEFAULT_PREFS,
    sound: false,
  })

  const blocked = {
    getItem() {
      throw new Error('blocked')
    },
    setItem() {
      throw new Error('blocked')
    },
  }
  assert.deepEqual(loadPrefs(blocked), DEFAULT_PREFS)
  assert.doesNotThrow(() => savePrefs({ sound: false }, blocked))
  assert.deepEqual(loadPrefs(), DEFAULT_PREFS)
})

test('retake thumbnails keep each shot aspect within the thumbnail bound', () => {
  assert.deepEqual(thumbSize({ width: 1080, height: 1440 }), { width: 72, height: 96 })
  assert.deepEqual(thumbSize({ width: 1440, height: 960 }), { width: 96, height: 64 })
  assert.deepEqual(thumbSize({ width: 1, height: 1000 }), { width: 1, height: 96 })
  assert.deepEqual(thumbSize({ width: 1000, height: 1 }), { width: 96, height: 1 })
  assert.deepEqual(thumbSize({ width: 1080, height: 1440 }, 48), { width: 36, height: 48 })
})

test('back closes the confirmation, sheets or retake before discarding the result', () => {
  const idle = {
    confirmDiscardOpen: false,
    settingsOpen: false,
    filterOpen: false,
    themeOpen: false,
    retake: null,
    hasResult: false,
  }
  assert.equal(backAction(idle), 'discard')
  assert.equal(backAction({ ...idle, hasResult: true }), 'request-discard')
  assert.equal(backAction({ ...idle, hasResult: true, retake: 0 }), 'cancel-retake')
  assert.equal(backAction({ ...idle, hasResult: true, confirmDiscardOpen: true }), 'cancel-discard')
  assert.equal(backAction({ ...idle, hasResult: true, settingsOpen: true }), 'close-settings')
  assert.equal(backAction({ ...idle, hasResult: true, filterOpen: true }), 'close-filters')
  assert.equal(backAction({ ...idle, hasResult: true, themeOpen: true }), 'close-theme')
  assert.equal(backAction({ ...idle, hasResult: true, themeOpen: true, confirmDiscardOpen: true }), 'cancel-discard')
})

test('back outcome keeps the guard alive for transient overlays and results', () => {
  const idle = {
    confirmDiscardOpen: false,
    settingsOpen: false,
    filterOpen: false,
    themeOpen: false,
    retake: null,
    hasResult: false,
  }
  assert.deepEqual(backOutcome(idle), { action: 'discard', staysGuarded: false })
  assert.deepEqual(backOutcome({ ...idle, hasResult: true }), { action: 'request-discard', staysGuarded: true })
  assert.deepEqual(backOutcome({ ...idle, hasResult: true, confirmDiscardOpen: true }), {
    action: 'cancel-discard',
    staysGuarded: true,
  })
  assert.deepEqual(backOutcome({ ...idle, hasResult: true, settingsOpen: true }), {
    action: 'close-settings',
    staysGuarded: true,
  })
  assert.deepEqual(backOutcome({ ...idle, hasResult: true, retake: 0 }), {
    action: 'cancel-retake',
    staysGuarded: true,
  })
})
