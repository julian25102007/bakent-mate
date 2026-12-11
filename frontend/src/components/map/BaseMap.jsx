import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '@/config'

const MAP_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
}

/**
 * Mapa base de MapLibre. Llama a onMapReady(map) cuando el mapa está cargado
 * y a onMapReady(null) cuando se destruye.
 */
export default function BaseMap({ onMapReady }) {
  const containerRef = useRef(null)
  const onReadyRef = useRef(onMapReady)

  useEffect(() => {
    onReadyRef.current = onMapReady
  }, [onMapReady])

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
    })

    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => onReadyRef.current?.(map))

    return () => {
      onReadyRef.current?.(null)
      map.remove()
    }
  }, [])

  return <div ref={containerRef} className="map-container" />
}
