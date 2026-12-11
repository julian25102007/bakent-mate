import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ParcelShell from '@/components/ui/ParcelShell'
import TerrainView from '@/components/map/TerrainView'
import VariableSelector from '@/components/map/VariableSelector'
import Hyetograph from '@/components/charts/Hyetograph'
import useAsync from '@/hooks/useAsync'
import useParcel from '@/hooks/useParcel'
import useMesh from '@/hooks/useMesh'
import useSimulation from '@/hooks/useSimulation'
import { useAuth } from '@/context/AuthContext'
import { getSimulationRaster, getFlowPaths } from '@/api/results'

const Stat = ({ label, value, unit }) => (
  <div className="info-box">
    <strong>{label}</strong>
    <span>
      {value} <small>{unit}</small>
    </span>
  </div>
)

export default function Simulation() {
  const { id } = useParams()
  const { can } = useAuth()
  const { data, loading, error } = useParcel(id)
  const mesh = useMesh(id)
  const { simulations, selected, setSelectedId, run, running, error: runError } = useSimulation(id)
  const [params, setParams] = useState(null)
  const [showFlow, setShowFlow] = useState(false)

  const raster = useAsync(() => (selected ? getSimulationRaster(selected.id) : null), [selected?.id])
  const flow = useAsync(() => getFlowPaths(id), [id])

  useEffect(() => {
    if (data && !params) {
      const { totalMm, durationMin } = data.inputs.rainfall
      setParams({ intensityMmH: Math.round((totalMm / (durationMin / 60)) * 10) / 10, durationMin })
    }
  }, [data, params])

  const set = (key) => (e) => setParams({ ...params, [key]: Number(e.target.value) })
  const valid = params && params.intensityMmH > 0 && params.durationMin > 0
  const stats = selected?.stats

  return (
    <ParcelShell
      parcelId={id}
      loading={loading}
      error={error}
      title="Simulación"
      subtitle={data?.parcel.name}
      panel={
        params && (
          <>
            <label className="field">
              <span>Intensidad (mm/h)</span>
              <input type="number" min="1" step="0.5" value={params.intensityMmH} onChange={set('intensityMmH')} />
            </label>
            <label className="field">
              <span>Duración (min)</span>
              <input type="number" min="5" step="5" value={params.durationMin} onChange={set('durationMin')} />
            </label>
            <button type="button" className="primary" disabled={!can('simulate') || !valid || running} onClick={() => run(params)}>
              {running ? 'Simulando…' : 'Lanzar simulación'}
            </button>
            {!can('simulate') && <small className="muted">Tu rol solo puede consultar resultados.</small>}
            {runError && <p className="error">{runError}</p>}

            <h3>Historial</h3>
            {simulations.length === 0 && <small className="muted">Sin simulaciones.</small>}
            <ul className="history">
              {simulations.map((s) => (
                <li key={s.id}>
                  <button type="button" className={s.id === selected?.id ? 'active' : ''} onClick={() => setSelectedId(s.id)}>
                    {s.params.intensityMmH} mm/h · {s.params.durationMin} min
                    <small>{new Date(s.createdAt).toLocaleString('es-MX')}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )
      }
    >
      <div className="split-view">
        <div className="split-top">
          {data && (
            <TerrainView parcel={data.parcel} mesh={mesh.data} raster={raster.data} flowPaths={showFlow ? flow.data : null} exportName={`escurrimiento-${data.parcel.name}`}>
              <VariableSelector showFlow={showFlow} onToggleFlow={setShowFlow} />
            </TerrainView>
          )}
          {!selected && <p className="center-note">Lanza una simulación para ver el mapa de escurrimiento.</p>}
        </div>

        {stats && (
          <div className="results-panel">
            <div className="cards">
              <Stat label="Precipitación" value={stats.rainfallMm} unit="mm" />
              <Stat label="Escurrimiento" value={stats.runoffMm} unit="mm" />
              <Stat label="Infiltración" value={stats.infiltrationMm} unit="mm" />
              <Stat label="Volumen" value={stats.volumeM3} unit="m³" />
              <Stat label="Caudal pico" value={stats.peakFlowM3s} unit="m³/s" />
            </div>
            <Hyetograph data={selected.hyetograph} />
          </div>
        )}
      </div>
    </ParcelShell>
  )
}
