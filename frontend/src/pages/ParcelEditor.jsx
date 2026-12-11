import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BaseMap from '@/components/map/BaseMap'
import PolygonDrawing from '@/components/map/PolygonDrawing'
import { createParcel } from '@/api/parcels'
import { polygonAreaM2, formatArea } from '@/utils/geo'

export default function ParcelEditor() {
  const navigate = useNavigate()
  const [map, setMap] = useState(null)
  const [feature, setFeature] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const areaM2 = feature ? polygonAreaM2(feature.geometry) : 0
  const canSave = Boolean(feature) && name.trim().length > 0 && !saving

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const parcel = await createParcel({ name: name.trim(), geometry: feature.geometry })
      navigate(`/parcels/${parcel.id}`)
    } catch {
      setError('No se pudo guardar la parcela. Intenta de nuevo.')
      setSaving(false)
    }
  }

  return (
    <div className="editor-layout">
      <aside className="side-panel">
        <Link to="/parcels">← Parcelas</Link>
        <h1>Nueva parcela</h1>

        <label className="field">
          <span>Nombre</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Parcela Norte" />
        </label>

        <div className="info-box">
          <strong>Superficie aproximada</strong>
          <span>{feature ? formatArea(areaM2) : '—'}</span>
          <small>El valor oficial lo calcula el servidor.</small>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="button" className="primary" disabled={!canSave} onClick={handleSave}>
          {saving ? 'Guardando…' : 'Guardar parcela'}
        </button>
      </aside>

      <main className="map-area">
        <BaseMap onMapReady={setMap} />
        <PolygonDrawing map={map} onChange={setFeature} />
      </main>
    </div>
  )
}
