import { STAMP_HEIGHT, STAMP_PAD, dateStampArt } from '../utils/date.js'

// Seven-segment date imprint for the viewfinder, matching what drawFilmDate bakes into the photo.
// `shotAspect` is shotW / shotH; sizes are in cqw (1% of the viewfinder width) so the stamp scales with it.
export default function DateStamp({ text, shotAspect }) {
  const art = dateStampArt(text)
  if (!art.width) return null
  const height = (STAMP_HEIGHT * 100) / shotAspect
  return (
    <svg
      viewBox={`0 0 ${art.width} ${art.height}`}
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        height: `${height}cqw`,
        width: `${(height * art.width) / art.height}cqw`,
        right: `${STAMP_PAD * 100}cqw`,
        bottom: `${STAMP_PAD * 100}cqw`,
        fill: '#f6ebd4',
        opacity: 0.95,
        filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.55))',
      }}
    >
      {art.polygons.map((points, index) => (
        <polygon key={index} points={points.map(([x, y]) => `${x},${y}`).join(' ')} />
      ))}
    </svg>
  )
}
