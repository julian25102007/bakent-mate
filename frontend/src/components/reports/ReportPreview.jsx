import { formatArea } from '@/utils/geo'
import { SOURCE_LABELS } from '@/utils/hydrology'

const Tag = ({ source }) => <span className={`tag ${source}`}>{SOURCE_LABELS[source]}</span>

// Vista previa del reporte técnico (se imprime o se guarda como PDF desde el navegador)
export default function ReportPreview({ parcel, inputs, simulation, scenarios }) {
  const { soil, landCover, rainfall } = inputs
  return (
    <article className="report">
      <h1>Reporte técnico de escurrimiento</h1>
      <p className="muted">
        Parcela <strong>{parcel.name}</strong> · {formatArea(parcel.areaM2)} · generado el {new Date().toLocaleDateString('es-MX')}
      </p>

      <h2>1. Datos de entrada</h2>
      <table>
        <tbody>
          <tr>
            <th>Suelo</th>
            <td>
              {soil.texture}, grupo {soil.hydroGroup}, infiltración {soil.infiltrationMmH} mm/h <Tag source={soil.source} />
            </td>
          </tr>
          <tr>
            <th>Cobertura</th>
            <td>
              {landCover.type}, CN {landCover.cn} <Tag source={landCover.source} />
            </td>
          </tr>
          <tr>
            <th>Precipitación</th>
            <td>
              {rainfall.totalMm} mm en {rainfall.durationMin} min, periodo de retorno {rainfall.returnPeriodYears} años <Tag source={rainfall.source} />
            </td>
          </tr>
        </tbody>
      </table>

      <h2>2. Última simulación</h2>
      {simulation ? (
        <table>
          <tbody>
            <tr><th>Parámetros</th><td>{simulation.params.intensityMmH} mm/h durante {simulation.params.durationMin} min (CN {simulation.params.cn})</td></tr>
            <tr><th>Precipitación total</th><td>{simulation.stats.rainfallMm} mm</td></tr>
            <tr><th>Escurrimiento</th><td>{simulation.stats.runoffMm} mm ({simulation.stats.volumeM3} m³)</td></tr>
            <tr><th>Infiltración / abstracción</th><td>{simulation.stats.infiltrationMm} mm</td></tr>
            <tr><th>Caudal pico</th><td>{simulation.stats.peakFlowM3s} m³/s (coeficiente {simulation.stats.runoffCoefficient})</td></tr>
            <tr><th>Método</th><td>{simulation.stats.method}</td></tr>
          </tbody>
        </table>
      ) : (
        <p className="muted">Aún no hay simulaciones para esta parcela.</p>
      )}

      <h2>3. Comparación de escenarios</h2>
      {scenarios?.length ? (
        <table>
          <thead>
            <tr><th>Escenario</th><th>Intensidad (mm/h)</th><th>Escurrimiento (mm)</th><th>Volumen (m³)</th><th>Caudal pico (m³/s)</th></tr>
          </thead>
          <tbody>
            {scenarios.map((s) => (
              <tr key={s.label}>
                <td>{s.label}</td>
                <td>{s.params.intensityMmH}</td>
                <td>{s.stats.runoffMm}</td>
                <td>{s.stats.volumeM3}</td>
                <td>{s.stats.peakFlowM3s}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">Sin escenarios.</p>
      )}
      <p className="muted">Los resultados provienen del motor hidrológico; las etiquetas indican si cada dato de entrada es medido o estimado.</p>
    </article>
  )
}
