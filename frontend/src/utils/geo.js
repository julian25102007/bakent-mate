const EARTH_RADIUS_M = 6378137

// Área aproximada (m²) de un anillo [lng, lat] usando proyección equirrectangular local.
// Suficiente para parcelas; el valor oficial lo calcula el backend (RF-01.7).
function ringAreaM2(ring) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const lat0 = toRad(ring.reduce((sum, [, lat]) => sum + lat, 0) / ring.length)
  const pts = ring.map(([lng, lat]) => [
    EARTH_RADIUS_M * toRad(lng) * Math.cos(lat0),
    EARTH_RADIUS_M * toRad(lat),
  ])
  let sum = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    sum += x1 * y2 - x2 * y1
  }
  return Math.abs(sum) / 2
}

export function polygonAreaM2(geometry) {
  if (!geometry || geometry.type !== 'Polygon') return 0
  const [outer, ...holes] = geometry.coordinates
  const holesArea = holes.reduce((acc, ring) => acc + ringAreaM2(ring), 0)
  return Math.max(ringAreaM2(outer) - holesArea, 0)
}

export function formatArea(m2) {
  if (m2 >= 10000) return `${(m2 / 10000).toFixed(2)} ha`
  return `${Math.round(m2)} m²`
}

// Devuelve [[minLng, minLat], [maxLng, maxLat]] para map.fitBounds
export function getBounds(geometry) {
  const coords = geometry.coordinates.flat()
  const lngs = coords.map((c) => c[0])
  const lats = coords.map((c) => c[1])
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ]
}

export const downloadDataUrl = (dataUrl, filename) => {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}
