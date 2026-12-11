import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

export async function listParcels() {
  if (USE_MOCKS) return mockApi.listParcels()
  const { data } = await client.get('/parcels')
  return data
}

export async function getParcel(id) {
  if (USE_MOCKS) return mockApi.getParcel(id)
  const { data } = await client.get(`/parcels/${id}`)
  return data
}

// payload: { name: string, geometry: GeoJSON Polygon (WGS84) }
export async function createParcel(payload) {
  if (USE_MOCKS) return mockApi.createParcel(payload)
  const { data } = await client.post('/parcels', payload)
  return data
}

export async function deleteParcel(id) {
  if (USE_MOCKS) return mockApi.deleteParcel(id)
  await client.delete(`/parcels/${id}`)
}
