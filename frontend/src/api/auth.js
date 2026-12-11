import client from './client'
import { USE_MOCKS } from '@/config'
import { mockApi } from '@/mocks/mockApi'

// Devuelve { token, user: { id, name, email, role } }
export async function login(email, password) {
  if (USE_MOCKS) return mockApi.login(email, password)
  const { data } = await client.post('/auth/login', { email, password })
  return data
}
