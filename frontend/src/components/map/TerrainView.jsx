import { useState } from 'react'
import MapView from './MapView'
import Legend from './Legend'
import Viewer3D from '@/components/viewer3d/Viewer3D'
import { downloadDataUrl } from '@/utils/geo'

/**
 * Vista 2D (MapLibre) o 3D (react-three-fiber) de una parcela.
 * children: controles adicionales superpuestos (selector de capa, etc.).
 */
export default function TerrainView({ parcel, mesh, raster, flowPaths, children, exportName = 'mapa' }) {
  const [view, setView] = useState('2d')
  const [map, setMap] = useState(null)
  const [exaggeration, setExaggeration] = useState(2)

  const handleExport = () => {
    if (view === '2d') {
      if (!map) return
      map.once('render', () => downloadDataUrl(map.getCanvas().toDataURL('image/png'), `${exportName}-2d.png`))
      map.triggerRepaint()
    } else {
      const canvas = document.querySelector('.viewer3d canvas')
      if (canvas) downloadDataUrl(canvas.toDataURL('image/png'), `${exportName}-3d.png`)
    }
  }

  return (
    <div className="map-area">
      {view === '2d' ? (
        <MapView parcel={parcel} raster={raster} flowPaths={flowPaths} onMapReady={setMap} />
      ) : mesh ? (
        <Viewer3D mesh={mesh} textureUrl={raster?.url} flowPaths={flowPaths} exaggeration={exaggeration} />
      ) : (
        <p className="center-note">Cargando malla…</p>
      )}

      <div className="map-toolbar no-print">
        <button type="button" className={view === '2d' ? 'active' : ''} onClick={() => setView('2d')}>
          2D
        </button>
        <button type="button" className={view === '3d' ? 'active' : ''} onClick={() => setView('3d')}>
          3D
        </button>
        <button type="button" onClick={handleExport}>
          Exportar PNG
        </button>
        {view === '3d' && (
          <label className="inline">
            Exageración vertical ×{exaggeration}
            <input type="range" min="1" max="10" step="0.5" value={exaggeration} onChange={(e) => setExaggeration(Number(e.target.value))} />
          </label>
        )}
      </div>

      {children}
      {raster && <Legend raster={raster} />}
    </div>
  )
}
