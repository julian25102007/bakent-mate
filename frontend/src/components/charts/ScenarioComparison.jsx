import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function SingleChart({ data, dataKey, title, color }) {
  return (
    <div className="chart-box">
      <h4>{title}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip />
          <Bar dataKey={dataKey} fill={color} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// scenarios: [{ label, stats: { runoffMm, volumeM3 } }]
export default function ScenarioComparison({ scenarios }) {
  const data = scenarios.map((s) => ({ label: s.label, runoffMm: s.stats.runoffMm, volumeM3: s.stats.volumeM3 }))
  return (
    <div className="chart-grid">
      <SingleChart data={data} dataKey="runoffMm" title="Lámina de escurrimiento (mm)" color="#2563eb" />
      <SingleChart data={data} dataKey="volumeM3" title="Volumen escurrido (m³)" color="#0f766e" />
    </div>
  )
}
