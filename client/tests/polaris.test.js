import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FRAME_COLOR,
  LAYOUTS,
  SHOT_H,
  SHOT_W,
  ZOOMS,
  coverRect,
  getLayoutSpec,
  zoomRect,
} from '../src/utils/layouts.js'
import { formatFilmDate, photoFilename } from '../src/utils/date.js'
import {
  BLEND_MODES,
  grainSizeCss,
  radialLayerCss,
  scanlineLayerCss,
} from '../src/utils/filterLayers.js'
import { FILTERS } from '../src/utils/presets.js'
import { DEFAULT_PREFS, TIMER_OPTIONS, loadPrefs, sanitizePrefs, savePrefs } from '../src/utils/prefs.js'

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

test('coverRect crops the source to the target aspect without distortion', () => {
  const landscape = coverRect(1920, 1080, SHOT_W, SHOT_H)
  assert.ok(Math.abs(landscape.sw / landscape.sh - SHOT_W / SHOT_H) < 1e-9)
  assert.equal(landscape.sh, 1080)
  assert.ok(landscape.sx > 0 && landscape.sy === 0)

  const portrait = coverRect(1080, 1920, SHOT_W, SHOT_H)
  assert.ok(Math.abs(portrait.sw / portrait.sh - SHOT_W / SHOT_H) < 1e-9)
  assert.equal(portrait.sw, 1080)
  assert.ok(portrait.sy > 0 && portrait.sx === 0)

  assert.deepEqual(coverRect(0, 0, 1, 1), { sx: 0, sy: 0, sw: 0, sh: 0 })
})

test('film date and filename formatting', () => {
  const date = new Date(2026, 11, 25, 9, 5, 7)
  assert.equal(formatFilmDate(date), "'26 12 25")
  assert.equal(photoFilename(date), 'polaris-20261225-090507.jpg')
})

test('zoomRect centre-crops the source for 1x, 2x and 5x', () => {
  assert.deepEqual(ZOOMS, [1, 2, 5])
  const base = coverRect(1920, 1080, SHOT_W, SHOT_H)
  assert.deepEqual(zoomRect(base, 1), base)

  for (const z of [2, 5]) {
    const zoomed = zoomRect(base, z)
    assert.ok(Math.abs(zoomed.sw - base.sw / z) < 1e-9, `${z}x width`)
    assert.ok(Math.abs(zoomed.sh - base.sh / z) < 1e-9, `${z}x height`)
    assert.ok(
      Math.abs(zoomed.sx + zoomed.sw / 2 - (base.sx + base.sw / 2)) < 1e-9,
      `${z}x stays centred horizontally`,
    )
    assert.ok(
      Math.abs(zoomed.sy + zoomed.sh / 2 - (base.sy + base.sh / 2)) < 1e-9,
      `${z}x stays centred vertically`,
    )
    assert.ok(Math.abs(zoomed.sw / zoomed.sh - SHOT_W / SHOT_H) < 1e-9, `${z}x keeps 3:4`)
    assert.ok(zoomed.sx >= base.sx && zoomed.sy >= base.sy)
    assert.ok(zoomed.sx + zoomed.sw <= base.sx + base.sw + 1e-9)
    assert.ok(zoomed.sy + zoomed.sh <= base.sy + base.sh + 1e-9)
  }

  for (const bad of [0, -2, NaN, undefined, '2']) {
    assert.deepEqual(zoomRect(base, bad), base)
  }
  const empty = { sx: 0, sy: 0, sw: 0, sh: 0 }
  assert.deepEqual(zoomRect(empty, 2), empty)
})

test('twelve filter looks are well formed, original unfiltered, warm paper frame', () => {
  assert.equal(FILTERS.length, 12)
  assert.equal(FILTERS[0].id, 'original')
  assert.equal(FILTERS[0].grade, 'none')
  assert.deepEqual(FILTERS[0].layers, [])
  assert.equal(new Set(FILTERS.map((filter) => filter.id)).size, FILTERS.length)
  assert.equal(new Set(FILTERS.map((filter) => filter.label)).size, FILTERS.length)
  assert.equal(FRAME_COLOR, '#fcfbf7')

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
      stamp: false,
      grid: true,
      timer: 5,
      junk: true,
    },
    storage,
  )
  assert.deepEqual(loadPrefs(storage), {
    sound: false,
    haptics: false,
    layoutId: 'grid4',
    filterId: 'bw',
    stamp: false,
    grid: true,
    timer: 5,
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
