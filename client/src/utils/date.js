// Classic film-camera imprint, e.g. '26 12 25.
export function formatFilmDate(date) {
  const yy = String(date.getFullYear() % 100).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `'${yy} ${mm} ${dd}`
}

export function photoFilename(date) {
  const p = (n) => String(n).padStart(2, '0')
  const stamp = `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`
  const time = `${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
  return `polaris-${stamp}-${time}.jpg`
}
