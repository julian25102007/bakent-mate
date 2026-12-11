// Miniatura de una parcela dibujada como polígono sobre un fondo verde oscuro
export default function ParcelThumb({ geometry }) {
  const W = 240
  const H = 140
  const pad = 22
  const ring = geometry.coordinates[0]
  const lat0 = (ring.reduce((s, [, lat]) => s + lat, 0) / ring.length) * (Math.PI / 180)
  const pts = ring.map(([lng, lat]) => [lng * Math.cos(lat0), lat])
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const k = Math.min((W - pad * 2) / (maxX - minX || 1), (H - pad * 2) / (maxY - minY || 1))
  const offX = (W - (maxX - minX) * k) / 2
  const offY = (H - (maxY - minY) * k) / 2
  const points = pts.map(([x, y]) => `${(offX + (x - minX) * k).toFixed(1)},${(offY + (maxY - y) * k).toFixed(1)}`).join(' ')

  return (
    <svg className="thumb" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="thumb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#c9f35b" strokeOpacity="0.12" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#34422b" />
      <rect width={W} height={H} fill="url(#thumb-grid)" />
      <polygon points={points} fill="#c9f35b" fillOpacity="0.28" stroke="#c9f35b" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
