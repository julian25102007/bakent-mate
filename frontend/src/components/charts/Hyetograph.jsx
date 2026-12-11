import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// Hietograma de diseño (intensidad) y escurrimiento por intervalo
export default function Hyetograph({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="tMin" unit=" min" />
        <YAxis yAxisId="i" label={{ value: 'mm/h', angle: -90, position: 'insideLeft' }} />
        <YAxis yAxisId="q" orientation="right" label={{ value: 'mm', angle: 90, position: 'insideRight' }} />
        <Tooltip />
        <Legend />
        <Bar yAxisId="i" dataKey="intensityMmH" name="Intensidad (mm/h)" fill="#60a5fa" />
        <Line yAxisId="q" dataKey="runoffMm" name="Escurrimiento (mm)" stroke="#1e3a8a" strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
