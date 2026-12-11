import client from './client'

// Bitácora de auditoría (solo administrador). Devuelve { total, items }.
export async function listAudit(params = {}) {
  const { data } = await client.get('/audit-logs', { params })
  return data
}
