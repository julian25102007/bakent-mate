const M_PER_DEG_LAT = 110540
const M_PER_DEG_LNG = 111320
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

// bounds = [oeste, sur, este, norte] en WGS84
export function getMeshSizeM(mesh) {
  const [w, s, e, n] = mesh.bounds
  const lat = ((s + n) / 2) * (Math.PI / 180)
  return { x: (e - w) * M_PER_DEG_LNG * Math.cos(lat), y: (n - s) * M_PER_DEG_LAT }
}

// Dimensiones de la escena 3D: la dimensión mayor mide targetSize unidades
export function getSceneDims(mesh, targetSize = 100) {
  const m = getMeshSizeM(mesh)
  const scale = targetSize / Math.max(m.x, m.y)
  return { sizeX: m.x * scale, sizeZ: m.y * scale, scale }
}

export function lngLatToGrid(mesh, lng, lat) {
  const [w, s, e, n] = mesh.bounds
  return {
    col: ((lng - w) / (e - w)) * (mesh.width - 1),
    row: ((n - lat) / (n - s)) * (mesh.height - 1),
  }
}

export function sampleElevation(mesh, lng, lat) {
  const { col, row } = lngLatToGrid(mesh, lng, lat)
  const c = clamp(Math.round(col), 0, mesh.width - 1)
  const r = clamp(Math.round(row), 0, mesh.height - 1)
  return mesh.values[r * mesh.width + c]
}

// [lng, lat] -> [x, y, z] de la escena
export function toScene(mesh, dims, exaggeration, lng, lat, lift = 0.4) {
  const { col, row } = lngLatToGrid(mesh, lng, lat)
  const x = (col / (mesh.width - 1) - 0.5) * dims.sizeX
  const z = (row / (mesh.height - 1) - 0.5) * dims.sizeZ
  const y = (sampleElevation(mesh, lng, lat) - mesh.min) * dims.scale * exaggeration + lift
  return [x, y, z]
}
