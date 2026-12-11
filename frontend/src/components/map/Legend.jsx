import { gradientCss, scaleStops, VARIABLES } from '@/utils/colorScales'

const RISK_LABELS = ['Bajo', 'Medio', 'Alto']

export default function Legend({ raster }) {
  const info = VARIABLES[raster.variable]
  if (!info) return null
  const stops = scaleStops(info.scale)
  const fmt = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2))

  return (
    <div className="legend">
      <strong>
        {info.label} {raster.unit && raster.variable !== 'risk' ? `(${raster.unit})` : ''}
      </strong>
      {raster.variable === 'risk' ? (
        <div className="legend-classes">
          {stops.map((c, i) => (
            <span key={c}>
              <i style={{ background: c }} /> {RISK_LABELS[i]}
            </span>
          ))}
        </div>
      ) : (
        <>
          <div className="legend-bar" style={{ background: gradientCss(info.scale) }} />
          <div className="legend-range">
            <span>{fmt(raster.min)}</span>
            <span>{fmt(raster.max)}</span>
          </div>
        </>
      )}
    </div>
  )
}
