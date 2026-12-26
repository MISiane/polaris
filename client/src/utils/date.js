// Film-camera date imprint, e.g. '26 12 25.
export function formatFilmDate(date) {
  const yy = String(date.getFullYear() % 100).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `'${yy} ${mm} ${dd}`
}

// Milliseconds from `now` until the next local midnight.
export function msUntilNextMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return Math.max(0, next.getTime() - now.getTime())
}

export function photoFilename(date) {
  const p = (n) => String(n).padStart(2, '0')
  const stamp = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`
  const time = `${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
  return `polaris-${stamp}-${time}.jpg`
}

// The imprint is drawn as seven-segment digits (digital-clock style).
export const STAMP_HEIGHT = 0.042 // digit height as a fraction of the shot height
export const STAMP_PAD = 0.045 // gap from the shot's right and bottom, as a fraction of its width

// Segment polygons on a 68-wide, 100-tall cell, shared by the saved photo (canvas) and the viewfinder (SVG).
const SEGMENTS = {
  a: [[12, 8], [17, 3], [53, 3], [58, 8], [53, 13], [17, 13]],
  b: [[57, 12], [62, 17], [62, 40], [57, 45], [52, 40], [52, 17]],
  c: [[57, 55], [62, 60], [62, 83], [57, 88], [52, 83], [52, 60]],
  d: [[12, 92], [17, 87], [53, 87], [58, 92], [53, 97], [17, 97]],
  e: [[13, 55], [18, 60], [18, 83], [13, 88], [8, 83], [8, 60]],
  f: [[13, 12], [18, 17], [18, 40], [13, 45], [8, 40], [8, 17]],
  g: [[12, 50], [17, 45], [53, 45], [58, 50], [53, 55], [17, 55]],
}

const DIGITS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abfgcd',
}

const APOSTROPHE = [[13, 0], [23, 0], [18, 24], [9, 24]]
const DIGIT_ADVANCE = 68
const SPACE_ADVANCE = 34
const APOSTROPHE_ADVANCE = 22

// Turns the imprint text into polygons in a 100-unit-tall box; width is the advance across the text.
export function dateStampArt(text) {
  const polygons = []
  let x = 0
  for (const char of String(text)) {
    if (DIGITS[char]) {
      for (const segment of DIGITS[char]) {
        polygons.push(SEGMENTS[segment].map(([px, py]) => [px + x, py]))
      }
      x += DIGIT_ADVANCE
    } else if (char === ' ') {
      x += SPACE_ADVANCE
    } else if (char === "'" || char === '’') {
      polygons.push(APOSTROPHE.map(([px, py]) => [px + x, py]))
      x += APOSTROPHE_ADVANCE
    }
  }
  return { width: x, height: 100, polygons }
}
