import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

export async function getSoil(parcelId) {
  if (USE_MOCKS) return mockApi.getInput(parcelId, 'soil')
  const { data } = await client.get(`/parcels/${parcelId}/soil`)
  return data
}

export async function saveSoil(parcelId, payload) {
  if (USE_MOCKS) return mockApi.saveInput(parcelId, 'soil', payload)
  const { data } = await client.put(`/parcels/${parcelId}/soil`, payload)
  return data
}
