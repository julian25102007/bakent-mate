import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

export async function getLandCover(parcelId) {
  if (USE_MOCKS) return mockApi.getInput(parcelId, 'landCover')
  const { data } = await client.get(`/parcels/${parcelId}/land-cover`)
  return data
}

export async function saveLandCover(parcelId, payload) {
  if (USE_MOCKS) return mockApi.saveInput(parcelId, 'landCover', payload)
  const { data } = await client.put(`/parcels/${parcelId}/land-cover`, payload)
  return data
}
