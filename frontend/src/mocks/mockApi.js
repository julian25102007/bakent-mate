import { polygonAreaM2, getBounds } from '../utils/geo'
import { scsRunoff } from '../utils/hydrology'
import { generateMesh, computeSlope, flowAccumulation, computeFlowPaths, runoffGrid, riskGrid } from './terrain'
import { gridToPngDataUrl } from './raster'

const KEYS = { parcels: 'mock_parcels', inputs: 'mock_inputs', sims: 'mock_simulations' }
const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms))

const USERS = [
  { id: '1', name: 'Ana Admin', email: 'admin@demo.mx', password: 'demo123', role: 'admin' },
  { id: '2', name: 'Tomás Técnico', email: 'tecnico@demo.mx', password: 'demo123', role: 'technician' },
  { id: '3', name: 'Hilda Hidróloga', email: 'analista@demo.mx', password: 'demo123', role: 'analyst' },
  { id: '4', name: 'Paco Productor', email: 'productor@demo.mx', password: 'demo123', role: 'producer' },
  { id: '5', name: 'Carla Consulta', email: 'consulta@demo.mx', password: 'demo123', role: 'viewer' },
]
export const DEMO_USERS = USERS.map(({ password, ...u }) => ({ ...u, password }))

const DEFAULT_INPUTS = {
  soil: { texture: 'Franco', hydroGroup: 'B', infiltrationMmH: 15, source: 'estimated' },
  landCover: { type: 'Cultivo en hileras', cn: 81, source: 'estimated' },
  rainfall: { totalMm: 60, durationMin: 120, returnPeriodYears: 10, source: 'estimated' },
}

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // almacenamiento no disponible
  }
}

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d

// ---------- Terreno (se genera una vez por parcela) ----------
const terrainCache = new Map()
function getTerrain(parcelId) {
  if (!terrainCache.has(parcelId)) {
    const parcel = read(KEYS.parcels, []).find((p) => p.id === parcelId)
    if (!parcel) throw new Error('Parcela no encontrada')
    const [[w, s], [e, n]] = getBounds(parcel.geometry)
    const mesh = generateMesh(parcelId, [w, s, e, n])
    const flow = flowAccumulation(mesh)
    terrainCache.set(parcelId, { mesh, slope: computeSlope(mesh), flow })
  }
  return terrainCache.get(parcelId)
}

function rasterResponse(mesh, variable, unit, grid) {
  return {
    variable,
    unit,
    url: gridToPngDataUrl({ ...grid, width: mesh.width, height: mesh.height, scale: variable }),
    bounds: mesh.bounds,
    min: grid.min,
    max: grid.max,
  }
}

// ---------- Simulación (SCS-CN + método racional) ----------
function computeSimulation(parcel, inputs, { intensityMmH, durationMin }) {
  const cn = inputs.landCover.cn
  const rainfallMm = (intensityMmH * durationMin) / 60
  const runoffMm = scsRunoff(rainfallMm, cn)
  const coef = rainfallMm > 0 ? runoffMm / rainfallMm : 0
  const areaHa = parcel.areaM2 / 10000

  const n = 12
  const center = (n - 1) * 0.4
  const sigma = n / 5
  const weights = Array.from({ length: n }, (_, i) => 0.4 + 1.2 * Math.exp(-((i - center) ** 2) / (2 * sigma ** 2)))
  const sumW = weights.reduce((a, b) => a + b, 0)
  const dtMin = durationMin / n
  let cumP = 0
  let prevQ = 0
  const hyetograph = weights.map((w, i) => {
    const depth = (rainfallMm * w) / sumW
    cumP += depth
    const cumQ = scsRunoff(cumP, cn)
    const point = { tMin: Math.round(i * dtMin), intensityMmH: round(depth / (dtMin / 60)), runoffMm: round(cumQ - prevQ) }
    prevQ = cumQ
    return point
  })

  return {
    params: { intensityMmH, durationMin, cn },
    stats: {
      rainfallMm: round(rainfallMm),
      runoffMm: round(runoffMm),
      infiltrationMm: round(rainfallMm - runoffMm),
      volumeM3: round((runoffMm / 1000) * parcel.areaM2, 1),
      peakFlowM3s: round((coef * intensityMmH * areaHa) / 360, 3),
      runoffCoefficient: round(coef, 3),
      cn,
      method: 'SCS-CN + método racional',
    },
    hyetograph,
  }
}

function findParcel(parcelId) {
  const parcel = read(KEYS.parcels, []).find((p) => p.id === parcelId)
  if (!parcel) throw new Error('Parcela no encontrada')
  return parcel
}

function getInputsSync(parcelId) {
  const stored = read(KEYS.inputs, {})[parcelId] ?? {}
  return {
    soil: { ...DEFAULT_INPUTS.soil, ...stored.soil },
    landCover: { ...DEFAULT_INPUTS.landCover, ...stored.landCover },
    rainfall: { ...DEFAULT_INPUTS.rainfall, ...stored.rainfall },
  }
}

export const mockApi = {
  // ----- Auth -----
  async login(email, password) {
    await delay()
    const user = USERS.find((u) => u.email === email.trim().toLowerCase() && u.password === password)
    if (!user) throw new Error('Credenciales inválidas')
    const { password: _pw, ...safe } = user
    return { token: `mock-token-${user.id}`, user: safe }
  },

  // ----- Parcelas -----
  async listParcels() {
    await delay()
    return read(KEYS.parcels, [])
  },
  async getParcel(id) {
    await delay()
    return findParcel(id)
  },
  async createParcel({ name, geometry }) {
    await delay()
    const parcel = {
      id: crypto.randomUUID(),
      name,
      geometry,
      areaM2: polygonAreaM2(geometry),
      createdAt: new Date().toISOString(),
    }
    write(KEYS.parcels, [...read(KEYS.parcels, []), parcel])
    return parcel
  },
  async deleteParcel(id) {
    await delay()
    write(KEYS.parcels, read(KEYS.parcels, []).filter((p) => p.id !== id))
    write(KEYS.sims, read(KEYS.sims, []).filter((s) => s.parcelId !== id))
    const inputs = read(KEYS.inputs, {})
    delete inputs[id]
    write(KEYS.inputs, inputs)
    terrainCache.delete(id)
  },

  // ----- Datos de entrada (soil | landCover | rainfall) -----
  async getInput(parcelId, section) {
    await delay(60)
    return getInputsSync(parcelId)[section]
  },
  async saveInput(parcelId, section, data) {
    await delay()
    const all = read(KEYS.inputs, {})
    all[parcelId] = { ...all[parcelId], [section]: data }
    write(KEYS.inputs, all)
    return data
  },

  // ----- Resultados del motor (simulados) -----
  async getMesh(parcelId) {
    await delay()
    return getTerrain(parcelId).mesh
  },
  async getTerrainRaster(parcelId, variable) {
    await delay()
    const { mesh, slope } = getTerrain(parcelId)
    const values = variable === 'slope' ? slope : mesh.values
    const grid = { values, min: Math.min(...values), max: Math.max(...values) }
    return rasterResponse(mesh, variable, variable === 'slope' ? '°' : 'm', grid)
  },
  async getFlowPaths(parcelId) {
    await delay()
    const { mesh, flow } = getTerrain(parcelId)
    return computeFlowPaths(mesh, flow)
  },

  // ----- Simulaciones -----
  async runSimulation(parcelId, params) {
    await delay(400)
    const sim = {
      id: crypto.randomUUID(),
      parcelId,
      createdAt: new Date().toISOString(),
      ...computeSimulation(findParcel(parcelId), getInputsSync(parcelId), params),
    }
    write(KEYS.sims, [sim, ...read(KEYS.sims, [])])
    return sim
  },
  async listSimulations(parcelId) {
    await delay(100)
    return read(KEYS.sims, []).filter((s) => s.parcelId === parcelId)
  },
  async compareScenarios(parcelId, scenarios) {
    await delay(300)
    const parcel = findParcel(parcelId)
    const inputs = getInputsSync(parcelId)
    return scenarios.map((sc) => {
      const { params, stats } = computeSimulation(parcel, inputs, sc)
      return { label: sc.label, params, stats }
    })
  },
  async getSimulationRaster(simulationId) {
    await delay()
    const sim = read(KEYS.sims, []).find((s) => s.id === simulationId)
    if (!sim) throw new Error('Simulación no encontrada')
    const { mesh, slope, flow } = getTerrain(sim.parcelId)
    return rasterResponse(mesh, 'runoff', 'mm', runoffGrid(sim.stats.runoffMm, slope, flow.acc))
  },
  async getRisk(simulationId, { type, thresholds }) {
    await delay()
    const sim = read(KEYS.sims, []).find((s) => s.id === simulationId)
    if (!sim) throw new Error('Simulación no encontrada')
    const parcel = findParcel(sim.parcelId)
    const { mesh, slope, flow } = getTerrain(sim.parcelId)
    const { values, pct } = riskGrid({ type, slope, acc: flow.acc, runoffMm: sim.stats.runoffMm, thresholds })
    const raster = rasterResponse(mesh, 'risk', 'nivel', { values, min: 1, max: 3 })
    const areaHa = (parcel.areaM2 / 10000) * 1
    return {
      raster,
      stats: ['low', 'medium', 'high'].map((level, i) => ({
        level,
        percent: round(pct[i], 1),
        areaHa: round((areaHa * pct[i]) / 100, 2),
      })),
    }
  },
}
