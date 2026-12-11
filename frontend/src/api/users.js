import client from './client'

// Usuarios (solo administrador). Se guardan en la base de datos del backend.
export async function listUsers() {
  const { data } = await client.get('/users')
  return data
}

// payload: { name, email, password, role }
export async function createUser(payload) {
  const { data } = await client.post('/users', payload)
  return data
}

// payload: { name?, email?, password?, isActive? }
export async function updateUser(id, payload) {
  const { data } = await client.patch(`/users/${id}`, payload)
  return data
}

export async function setUserRole(id, role) {
  const { data } = await client.put(`/users/${id}/roles`, { role })
  return data
}
