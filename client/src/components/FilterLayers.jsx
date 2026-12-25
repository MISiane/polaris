import {
  getGrainTile,
  grainSizeCss,
  radialLayerCss,
  scanlineLayerCss,
} from '../utils/filterLayers.js'

// Live preview of a filter's layers over the <video>; `mini` swatches skip grain/scanlines.
export default function FilterLayers({ layers, mini = false }) {
  if (!layers?.length) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {layers.map((layer, index) => {
        if (layer.type === 'radial') {
          return (
            <div
              key={index}
              className="absolute inset-0"
              style={{ background: radialLayerCss(layer), mixBlendMode: layer.blend }}
            />
          )
        }
        if (mini) return null
        if (layer.type === 'grain') {
          return (
            <div
              key={index}
              className="absolute inset-0"
              style={{
                backgroundImage: `url("${getGrainTile().url}")`,
                backgroundSize: grainSizeCss(),
                mixBlendMode: layer.blend,
                opacity: layer.opacity,
              }}
            />
          )
        }
        if (layer.type === 'scanlines') {
          return (
            <div
              key={index}
              className="absolute inset-0"
              style={{
                backgroundImage: scanlineLayerCss(layer),
                mixBlendMode: layer.blend,
                opacity: layer.opacity,
              }}
            />
          )
        }
        return null
      })}
    </div>
  )
}
