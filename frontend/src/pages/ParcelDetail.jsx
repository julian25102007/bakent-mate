import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ParcelShell from '@/components/ui/ParcelShell'
import TerrainView from '@/components/map/TerrainView'
import VariableSelector from '@/components/map/VariableSelector'
import SoilForm from '@/components/forms/SoilForm'
import LandCoverForm from '@/components/forms/LandCoverForm'
import RainfallForm from '@/components/forms/RainfallForm'
import useAsync from '@/hooks/useAsync'
import useParcel from '@/hooks/useParcel'
import useMesh from '@/hooks/useMesh'
import { useAuth } from '@/context/AuthContext'
import { getTerrainRaster, getFlowPaths } from '@/api/results'
import { saveSoil } from '@/api/soil'
import { saveLandCover } from '@/api/landCover'
import { saveRainfall } from '@/api/rainfall'
import { formatArea } from '@/utils/geo'

const LAYER_OPTIONS = [
  ['none', 'Sin capa'],
  ['elevation', 'Elevación'],
  ['slope', 'Pendiente'],
]

export default function ParcelDetail() {
  const { id } = useParams()
  const { can } = useAuth()
  const { data, loading, error } = useParcel(id)
  const mesh = useMesh(id)
  const [inputs, setInputs] = useState(null)
  const [tab, setTab] = useState('terrain')
  const [variable, setVariable] = useState('elevation')
  const [showFlow, setShowFlow] = useState(true)

  const raster = useAsync(() => (variable === 'none' ? null : getTerrainRaster(id, variable)), [id, variable])
  const flow = useAsync(() => getFlowPaths(id), [id])

  useEffect(() => {
    if (data) setInputs(data.inputs)
  }, [data])

  const saveSection = (section, api) => async (payload) => {
    const saved = await api(id, payload)
    setInputs((prev) => ({ ...prev, [section]: saved }))
  }

  const parcel = data?.parcel
  const editable = can('inputs:write')

  return (
    <ParcelShell
      parcelId={id}
      loading={loading}
      error={error}
      title={parcel?.name}
      panel={
        parcel && (
          <div className="info-box">
            <strong>Superficie</strong>
            <span>{formatArea(parcel.areaM2)}</span>
          </div>
        )
      }
    >
      <div className="tabs no-print">
        <button type="button" className={tab === 'terrain' ? 'active' : ''} onClick={() => setTab('terrain')}>
          Terreno 2D / 3D
        </button>
        <button type="button" className={tab === 'data' ? 'active' : ''} onClick={() => setTab('data')}>
          Datos de entrada
        </button>
      </div>

      {tab === 'terrain' && parcel && (
        <TerrainView parcel={parcel} mesh={mesh.data} raster={raster.data} flowPaths={showFlow ? flow.data : null} exportName={`terreno-${parcel.name}`}>
          <VariableSelector options={LAYER_OPTIONS} value={variable} onChange={setVariable} showFlow={showFlow} onToggleFlow={setShowFlow} />
        </TerrainView>
      )}

      {tab === 'data' && inputs && (
        <div className="page">
          <div className="forms-grid">
            <SoilForm value={inputs.soil} disabled={!editable} onSave={saveSection('soil', saveSoil)} />
            <LandCoverForm value={inputs.landCover} soilGroup={inputs.soil.hydroGroup} disabled={!editable} onSave={saveSection('landCover', saveLandCover)} />
            <RainfallForm value={inputs.rainfall} disabled={!editable} onSave={saveSection('rainfall', saveRainfall)} />
          </div>
        </div>
      )}
    </ParcelShell>
  )
}
