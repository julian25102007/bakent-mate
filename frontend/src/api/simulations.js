import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

// params: { intensityMmH, durationMin }
export async function runSimulation(parcelId, params) {
  if (USE_MOCKS) return mockApi.runSimulation(parcelId, params)
  const { data } = await client.post(`/parcels/${parcelId}/simulations`, params)
  return data
}

export async function listSimulations(parcelId) {
  if (USE_MOCKS) return mockApi.listSimulations(parcelId)
  const { data } = await client.get(`/parcels/${parcelId}/simulations`)
  return data
}

// scenarios: [{ label, intensityMmH, durationMin }]
export async function compareScenarios(parcelId, scenarios) {
  if (USE_MOCKS) return mockApi.compareScenarios(parcelId, scenarios)
  const { data } = await client.post(`/parcels/${parcelId}/scenarios/compare`, { scenarios })
  return data
}
