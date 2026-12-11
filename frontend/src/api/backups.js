import client from './client'

export async function listBackups() {
  const { data } = await client.get('/admin/backups')
  return data
}

export async function createBackup() {
  const { data } = await client.post('/admin/backups')
  return data
}
