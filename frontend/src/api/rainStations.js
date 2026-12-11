import client from './client'

// Estaciones meteorológicas
export async function listStations(params = {}) {
  const { data } = await client.get('/rain-stations', { params })
  return data
}

// payload: { code, name, lng, lat, elevationM?, state?, source: 'manual'|'smn'|'other', active }
export async function createStation(payload) {
  const { data } = await client.post('/rain-stations', payload)
  return data
}

// Sincroniza estaciones del SMN por clave. Devuelve { jobId, job }.
export async function syncStations(codes) {
  const { data } = await client.post('/rain-stations/sync', { codes })
  return data
}

// Eventos de lluvia
export async function listEvents(params = {}) {
  const { data } = await client.get('/rain-events', { params })
  return data
}

// Importa CSV o Excel. Opciones: stationId, parcelId, source, dryRun.
export async function importEvents(file, { stationId, parcelId, source = 'measured', dryRun = false } = {}) {
  const form = new FormData()
  form.append('file', file)
  if (stationId) form.append('stationId', stationId)
  if (parcelId) form.append('parcelId', parcelId)
  form.append('source', source)
  form.append('dryRun', String(dryRun))
  const { data } = await client.post('/rain-events/import', form, {
    headers: { 'Content-Type': undefined },
  })
  return data
}
