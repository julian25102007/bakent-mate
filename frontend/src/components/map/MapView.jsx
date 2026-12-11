import { useEffect, useState } from 'react'
import BaseMap from './BaseMap'
import VectorLayer from './VectorLayer'
import RasterLayer from './RasterLayer'
import { getBounds } from '@/utils/geo'

// Mapa 2D de una parcela con raster y rutas de flujo opcionales
export default function MapView({ parcel, raster, flowPaths, onMapReady }) {
  const [map, setMap] = useState(null)

  const handleReady = (m) => {
    setMap(m)
    onMapReady?.(m)
  }

  useEffect(() => {
    if (map && parcel) map.fitBounds(getBounds(parcel.geometry), { padding: 60, duration: 0 })
  }, [map, parcel])

  return (
    <>
      <BaseMap onMapReady={handleReady} />
      {raster && <RasterLayer map={map} url={raster.url} bounds={raster.bounds} />}
      {parcel && <VectorLayer map={map} id="parcel" data={parcel.geometry} fillOpacity={raster ? 0 : 0.2} />}
      {flowPaths && <VectorLayer map={map} id="flow" data={flowPaths} color="#0ea5e9" lineWidth={2.5} />}
    </>
  )
}
