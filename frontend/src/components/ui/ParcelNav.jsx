import { NavLink } from 'react-router-dom'

export default function ParcelNav({ parcelId }) {
  const base = `/parcels/${parcelId}`
  const items = [
    [base, 'Terreno y datos', true],
    [`${base}/simulation`, 'Simulación'],
    [`${base}/risk`, 'Riesgo'],
    [`${base}/comparison`, 'Comparación'],
    [`${base}/report`, 'Reporte'],
  ]
  return (
    <nav className="parcel-nav">
      {items.map(([to, label, end]) => (
        <NavLink key={to} to={to} end={end}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
