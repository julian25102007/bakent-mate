import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

export async function getRainfall(parcelId) {
  if (USE_MOCKS) return mockApi.getInput(parcelId, 'rainfall')
  const { data } = await client.get(`/parcels/${parcelId}/rainfall`)
  return data
}

export async function saveRainfall(parcelId, payload) {
  if (USE_MOCKS) return mockApi.saveInput(parcelId, 'rainfall', payload)
  const { data } = await client.put(`/parcels/${parcelId}/rainfall`, payload)
  return data
}
