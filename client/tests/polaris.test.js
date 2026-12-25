import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FRAME_COLOR,
  LAYOUTS,
  SHOT_H,
  SHOT_W,
  coverRect,
  getLayoutSpec,
} from '../src/utils/layouts.js'
import { formatFilmDate, photoFilename } from '../src/utils/date.js'
import { FILTERS } from '../src/utils/presets.js'
import { DEFAULT_PREFS, loadPrefs, sanitizePrefs, savePrefs } from '../src/utils/prefs.js'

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

test('six filter presets, original unfiltered, warm paper frame', () => {
  assert.equal(FILTERS.length, 6)
  assert.equal(FILTERS[0].css, 'none')
  assert.ok(FILTERS.every((filter) => filter.id && filter.label && filter.css))
  assert.equal(FRAME_COLOR, '#fcfbf7')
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
  assert.deepEqual(sanitizePrefs({ layoutId: 'strip3', filterId: 'vintage', stamp: false }), {
    ...DEFAULT_PREFS,
    layoutId: 'strip3',
    filterId: 'vintage',
    stamp: false,
  })

  const store = new Map()
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
  savePrefs(
    { sound: false, haptics: false, layoutId: 'grid4', filterId: 'bw', stamp: false, junk: true },
    storage,
  )
  assert.deepEqual(loadPrefs(storage), {
    sound: false,
    haptics: false,
    layoutId: 'grid4',
    filterId: 'bw',
    stamp: false,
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
