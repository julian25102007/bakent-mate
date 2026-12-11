import { useState } from 'react'
import { useParams } from 'react-router-dom'
import ParcelShell from '@/components/ui/ParcelShell'
import TerrainView from '@/components/map/TerrainView'
import useAsync from '@/hooks/useAsync'
import useParcel from '@/hooks/useParcel'
import useMesh from '@/hooks/useMesh'
import useSimulation from '@/hooks/useSimulation'
import { getRisk } from '@/api/results'

const LEVEL_LABELS = { low: 'Bajo', medium: 'Medio', high: 'Alto' }

export default function Risk() {
  const { id } = useParams()
  const { data, loading, error } = useParcel(id)
  const mesh = useMesh(id)
  const { simulations, selected, setSelectedId } = useSimulation(id)
  const [type, setType] = useState('flood')
  const [medium, setMedium] = useState(0.2)
  const [high, setHigh] = useState(0.45)

  const risk = useAsync(
    () => (selected ? getRisk(selected.id, { type, thresholds: [medium, high] }) : null),
    [selected?.id, type, medium, high]
  )

  const changeMedium = (v) => {
    setMedium(v)
    if (high <= v) setHigh(Math.min(v + 0.05, 0.95))
  }

  return (
    <ParcelShell
      parcelId={id}
      loading={loading}
      error={error}
      title="Susceptibilidad"
      subtitle={data?.parcel.name}
      panel={
        <>
          {simulations.length === 0 ? (
            <p className="muted">Primero ejecuta una simulación para calcular el riesgo.</p>
          ) : (
            <>
              <label className="field">
                <span>Simulación</span>
                <select value={selected?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)}>
                  {simulations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.params.intensityMmH} mm/h · {s.params.durationMin} min
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Tipo de riesgo</span>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="flood">Inundación</option>
                  <option value="erosion">Erosión</option>
                </select>
              </label>
              <label className="field">
                <span>Umbral nivel medio: {medium.toFixed(2)}</span>
                <input type="range" min="0.05" max="0.9" step="0.01" value={medium} onChange={(e) => changeMedium(Number(e.target.value))} />
              </label>
              <label className="field">
                <span>Umbral nivel alto: {high.toFixed(2)}</span>
                <input type="range" min={Math.min(medium + 0.05, 0.95)} max="0.95" step="0.01" value={high} onChange={(e) => setHigh(Number(e.target.value))} />
              </label>

              {risk.data && (
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Nivel</th>
                      <th>%</th>
                      <th>ha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {risk.data.stats.map((s) => (
                      <tr key={s.level}>
                        <td>{LEVEL_LABELS[s.level]}</td>
                        <td>{s.percent}</td>
                        <td>{s.areaHa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </>
      }
    >
      {data && (
        <TerrainView parcel={data.parcel} mesh={mesh.data} raster={risk.data?.raster ?? null} exportName={`riesgo-${type}-${data.parcel.name}`} />
      )}
    </ParcelShell>
  )
}
