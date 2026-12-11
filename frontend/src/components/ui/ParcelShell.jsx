import { Link } from 'react-router-dom'
import ParcelNav from './ParcelNav'

// Estructura común de las páginas de una parcela: panel lateral + área principal
export default function ParcelShell({ parcelId, title, subtitle, panel, children, loading, error }) {
  return (
    <div className="editor-layout">
      <aside className="side-panel no-print">
        <Link to="/parcels">← Parcelas</Link>
        <ParcelNav parcelId={parcelId} />
        {error && <p className="error">No se pudo cargar la parcela.</p>}
        {loading && <p>Cargando…</p>}
        {title && <h1>{title}</h1>}
        {subtitle && <p className="muted">{subtitle}</p>}
        {panel}
      </aside>
      <section className="main-area">{children}</section>
    </div>
  )
}
