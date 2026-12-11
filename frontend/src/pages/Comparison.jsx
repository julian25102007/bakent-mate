import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ParcelShell from '@/components/ui/ParcelShell'
import ScenarioComparison from '@/components/charts/ScenarioComparison'
import useAsync from '@/hooks/useAsync'
import useParcel from '@/hooks/useParcel'
import { compareScenarios } from '@/api/simulations'

const DEFAULT_SCENARIOS = [
  { label: 'Baja', intensityMmH: 20 },
  { label: 'Media', intensityMmH: 50 },
  { label: 'Alta', intensityMmH: 90 },
]

export default function Comparison() {
  const { id } = useParams()
  const { data, loading, error } = useParcel(id)
  const [scenarios, setScenarios] = useState(DEFAULT_SCENARIOS)
  const [durationMin, setDurationMin] = useState(60)
  const [applied, setApplied] = useState(null)

  useEffect(() => {
    if (data) {
      setDurationMin(data.inputs.rainfall.durationMin)
      setApplied({ scenarios: DEFAULT_SCENARIOS, durationMin: data.inputs.rainfall.durationMin })
    }
  }, [data])

  const results = useAsync(
    () => (applied ? compareScenarios(id, applied.scenarios.map((s) => ({ ...s, durationMin: applied.durationMin }))) : null),
    [applied]
  )

  const setIntensity = (i, value) =>
    setScenarios(scenarios.map((s, k) => (k === i ? { ...s, intensityMmH: Number(value) } : s)))

  return (
    <ParcelShell
      parcelId={id}
      loading={loading}
      error={error}
      title="Comparación de escenarios"
      subtitle={data?.parcel.name}
      panel={
        <>
          <label className="field">
            <span>Duración común (min)</span>
            <input type="number" min="5" step="5" value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} />
          </label>
          {scenarios.map((s, i) => (
            <label className="field" key={s.label}>
              <span>Intensidad {s.label.toLowerCase()} (mm/h)</span>
              <input type="number" min="1" step="1" value={s.intensityMmH} onChange={(e) => setIntensity(i, e.target.value)} />
            </label>
          ))}
          <button type="button" className="primary" onClick={() => setApplied({ scenarios, durationMin })}>
            Comparar
          </button>
        </>
      }
    >
      <div className="page wide">
        {results.loading && <p>Calculando escenarios…</p>}
        {results.data && (
          <>
            <ScenarioComparison scenarios={results.data} />
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Escenario</th>
                  <th>Intensidad (mm/h)</th>
                  <th>Lluvia (mm)</th>
                  <th>Escurrimiento (mm)</th>
                  <th>Volumen (m³)</th>
                  <th>Caudal pico (m³/s)</th>
                </tr>
              </thead>
              <tbody>
                {results.data.map((s) => (
                  <tr key={s.label}>
                    <td>{s.label}</td>
                    <td>{s.params.intensityMmH}</td>
                    <td>{s.stats.rainfallMm}</td>
                    <td>{s.stats.runoffMm}</td>
                    <td>{s.stats.volumeM3}</td>
                    <td>{s.stats.peakFlowM3s}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </ParcelShell>
  )
}
