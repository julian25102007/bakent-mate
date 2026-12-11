import client from './client'

export async function listReports(parcelId) {
  const { data } = await client.get('/reports', { params: { parcelId } })
  return data
}

export async function getReport(id) {
  const { data } = await client.get(`/reports/${id}`)
  return data
}

// format: 'pdf' | 'xlsx'. Responde 202 con el reporte y su trabajo.
export async function createReport({ parcelId, simulationId, format }) {
  const { data } = await client.post('/reports', { parcelId, simulationId, format })
  return data
}

// Descarga el archivo generado por el servidor (requiere sesión).
export async function downloadReport(id, filename) {
  const response = await client.get(`/reports/${id}/download`, { responseType: 'blob' })
  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
