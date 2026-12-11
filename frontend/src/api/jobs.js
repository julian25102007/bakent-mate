import client from './client'

export async function getJob(id) {
  const { data } = await client.get(`/jobs/${id}`)
  return data
}
