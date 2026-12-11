import { getMeshSizeM } from '../utils/meshGeometry'

function hash01(str) {
  let h = 2166136261
  for (const ch of str) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

// Malla sintética de elevación (m) para el área de una parcela
export function generateMesh(parcelId, bounds, size = 60) {
  const p1 = hash01(`${parcelId}a`)
  const p2 = hash01(`${parcelId}b`)
  const p3 = hash01(`${parcelId}c`)
  const values = []
  let min = Infinity
  let max = -Infinity
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const x = c / (size - 1)
      const y = r / (size - 1)
      const z =
        600 +
        40 * (0.6 * (1 - y) + 0.4 * (1 - x)) +
        6 * Math.sin(2 * Math.PI * (x * 1.5 + p1)) * Math.cos(2 * Math.PI * (y * 1.2 + p2)) +
        3 * Math.sin(2 * Math.PI * (x * 3 + y * 2 + p3))
      const v = Math.round(z * 10) / 10
      values.push(v)
      min = Math.min(min, v)
      max = Math.max(max, v)
    }
  }
  const meters = getMeshSizeM({ bounds })
  return {
    width: size,
    height: size,
    bounds,
    crs: 'EPSG:4326',
    resolutionM: Math.round(Math.max(meters.x, meters.y) / (size - 1)),
    min,
    max,
    values,
  }
}

export function computeSlope(mesh) {
  const { width: w, height: h, values } = mesh
  const size = getMeshSizeM(mesh)
  const dx = size.x / (w - 1)
  const dy = size.y / (h - 1)
  const out = new Float32Array(w * h)
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const c0 = Math.max(c - 1, 0)
      const c1 = Math.min(c + 1, w - 1)
      const r0 = Math.max(r - 1, 0)
      const r1 = Math.min(r + 1, h - 1)
      const dzdx = (values[r * w + c1] - values[r * w + c0]) / ((c1 - c0) * dx)
      const dzdy = (values[r1 * w + c] - values[r0 * w + c]) / ((r1 - r0) * dy)
      out[r * w + c] = (Math.atan(Math.hypot(dzdx, dzdy)) * 180) / Math.PI
    }
  }
  return out
}

// Dirección (D8) y acumulación de flujo simples
export function flowAccumulation(mesh) {
  const { width: w, height: h, values } = mesh
  const n = w * h
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => values[b] - values[a])
  const acc = new Float32Array(n).fill(1)
  const dir = new Int32Array(n).fill(-1)
  for (const i of order) {
    const r = Math.floor(i / w)
    const c = i % w
    let best = -1
    let bestDrop = 0
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue
        const rr = r + dr
        const cc = c + dc
        if (rr < 0 || cc < 0 || rr >= h || cc >= w) continue
        const j = rr * w + cc
        const drop = (values[i] - values[j]) / (dr && dc ? 1.414 : 1)
        if (drop > bestDrop) {
          bestDrop = drop
          best = j
        }
      }
    }
    if (best >= 0) {
      dir[i] = best
      acc[best] += acc[i]
    }
  }
  return { acc, dir }
}

// Rutas de escurrimiento como GeoJSON (LineString en WGS84)
export function computeFlowPaths(mesh, flow, count = 10) {
  const { width: w, height: h, values, bounds } = mesh
  const [west, south, east, north] = bounds
  const sorted = Array.from(values).sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const heads = []
  for (let i = 0; i < w * h; i++) if (flow.acc[i] === 1 && values[i] >= median) heads.push(i)
  const step = Math.max(Math.floor(heads.length / count), 1)
  const toLngLat = (i) => [
    west + ((i % w) / (w - 1)) * (east - west),
    north - (Math.floor(i / w) / (h - 1)) * (north - south),
  ]
  const features = []
  for (let k = 0; k < heads.length && features.length < count; k += step) {
    const path = []
    let i = heads[k]
    while (i >= 0 && path.length < w * h) {
      path.push(i)
      i = flow.dir[i]
    }
    if (path.length < 6) continue
    features.push({
      type: 'Feature',
      properties: { accumulation: flow.acc[path[path.length - 1]] },
      geometry: { type: 'LineString', coordinates: path.map(toLngLat) },
    })
  }
  return { type: 'FeatureCollection', features }
}

const maxOf = (arr) => arr.reduce((m, v) => (v > m ? v : m), -Infinity)
const minOf = (arr) => arr.reduce((m, v) => (v < m ? v : m), Infinity)

export function runoffGrid(runoffMm, slope, acc) {
  const maxS = maxOf(slope) || 1
  const logMax = Math.log(maxOf(acc)) || 1
  const factors = Array.from(slope, (s, i) => 0.7 + 0.6 * (s / maxS) + 0.5 * (Math.log(acc[i]) / logMax))
  const mean = factors.reduce((a, b) => a + b, 0) / factors.length
  const values = Float32Array.from(factors, (f) => (runoffMm * f) / mean)
  return { values, min: minOf(values), max: maxOf(values) }
}

// Clasifica cada celda en nivel 1 (bajo), 2 (medio) o 3 (alto) según umbrales configurables
export function riskGrid({ type, slope, acc, runoffMm, thresholds }) {
  const [t1, t2] = thresholds
  const maxS = maxOf(slope) || 1
  const logMax = Math.log(maxOf(acc)) || 1
  const rf = 0.4 + 0.6 * Math.min(runoffMm / 40, 1)
  const counts = [0, 0, 0]
  const values = Float32Array.from(slope, (s, i) => {
    const base = type === 'flood' ? Math.log(acc[i]) / logMax : s / maxS
    const idx = base * rf
    const level = idx < t1 ? 1 : idx < t2 ? 2 : 3
    counts[level - 1] += 1
    return level
  })
  const total = values.length
  return { values, pct: counts.map((c) => (c / total) * 100) }
}
