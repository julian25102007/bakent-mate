import useAsync from './useAsync'
import { getParcel } from '@/api/parcels'
import { getSoil } from '@/api/soil'
import { getLandCover } from '@/api/landCover'
import { getRainfall } from '@/api/rainfall'

// Parcela + datos de entrada (suelo, cobertura, precipitación)
export default function useParcel(id) {
  return useAsync(async () => {
    const [parcel, soil, landCover, rainfall] = await Promise.all([
      getParcel(id),
      getSoil(id),
      getLandCover(id),
      getRainfall(id),
    ])
    return { parcel, inputs: { soil, landCover, rainfall } }
  }, [id])
}
