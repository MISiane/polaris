import FilterLayers from './FilterLayers.jsx'

const SWATCH = 'linear-gradient(135deg, #e8b78a 0%, #b96f4a 38%, #3c5a6b 72%, #f3dfbf 100%)'

// Small preview disc: base gradient through the filter's grade, plus its gradient layers.
export default function FilterSwatch({ filter, className = 'h-11 w-11' }) {
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-full ${className}`}>
      <span className="absolute inset-0" style={{ background: SWATCH, filter: filter.grade }} />
      <FilterLayers layers={filter.layers} mini />
    </span>
  )
}
