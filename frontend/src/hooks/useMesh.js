import useAsync from './useAsync'
import { getMesh } from '@/api/results'
import { loadMesh } from '@/utils/loadMesh'

export default function useMesh(parcelId) {
  return useAsync(() => getMesh(parcelId).then(loadMesh), [parcelId])
}
