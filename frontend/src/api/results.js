import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

// Malla de elevación (JSON)
export async function getMesh(parcelId) {
  if (USE_MOCKS) return mockApi.getMesh(parcelId)
  const { data } = await client.get(`/parcels/${parcelId}/mesh`)
  return data
}

// variable: 'elevation' | 'slope'  ->  { variable, unit, url, bounds, min, max }
export async function getTerrainRaster(parcelId, variable) {
  if (USE_MOCKS) return mockApi.getTerrainRaster(parcelId, variable)
  const { data } = await client.get(`/parcels/${parcelId}/rasters/${variable}`)
  return data
}

// Rutas de escurrimiento (GeoJSON)
export async function getFlowPaths(parcelId) {
  if (USE_MOCKS) return mockApi.getFlowPaths(parcelId)
  const { data } = await client.get(`/parcels/${parcelId}/flow-paths`)
  return data
}

export async function getSimulationRaster(simulationId) {
  if (USE_MOCKS) return mockApi.getSimulationRaster(simulationId)
  const { data } = await client.get(`/simulations/${simulationId}/rasters/runoff`)
  return data
}

// type: 'flood' | 'erosion'; thresholds: [medio, alto] en 0-1
// -> { raster, stats: [{ level, percent, areaHa }] }
export async function getRisk(simulationId, { type, thresholds }) {
  if (USE_MOCKS) return mockApi.getRisk(simulationId, { type, thresholds })
  const { data } = await client.get(`/simulations/${simulationId}/risk`, {
    params: { type, medium: thresholds[0], high: thresholds[1] },
  })
  return data
}
