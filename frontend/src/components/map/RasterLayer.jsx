import { useEffect } from 'react'

/**
 * Superpone un PNG georreferenciado. bounds = [oeste, sur, este, norte] en WGS84.
 * Se inserta debajo de la capa "parcel-fill" para que el contorno de la parcela quede encima.
 */
export default function RasterLayer({ map, id = 'raster', url, bounds, opacity = 0.8 }) {
  const boundsKey = JSON.stringify(bounds)

  useEffect(() => {
    if (!map || !url) return undefined
    const [w, s, e, n] = JSON.parse(boundsKey)

    map.addSource(id, {
      type: 'image',
      url,
      coordinates: [
        [w, n],
        [e, n],
        [e, s],
        [w, s],
      ],
    })
    map.addLayer(
      { id, type: 'raster', source: id, paint: { 'raster-opacity': opacity, 'raster-fade-duration': 0 } },
      map.getLayer('parcel-fill') ? 'parcel-fill' : undefined
    )

    return () => {
      try {
        if (map.getLayer(id)) map.removeLayer(id)
        if (map.getSource(id)) map.removeSource(id)
      } catch {
        // el mapa ya fue destruido
      }
    }
  }, [map, id, url, boundsKey, opacity])

  return null
}
