import { useState } from 'react'
import useAsync from '@/hooks/useAsync'
import { listAudit } from '@/api/audit'
import { errorMessage } from '@/utils/errors'

export default function Audit() {
  const [filters, setFilters] = useState({ action: '', entity: '', from: '', to: '' })
  const [applied, setApplied] = useState({})
  const audit = useAsync(() => listAudit(applied), [JSON.stringify(applied)])

  const apply = (e) => {
    e.preventDefault()
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
    setApplied(clean)
  }

  return (
    <div className="page">
      <h1>Bitácora</h1>
      <p className="muted">Registro de acciones de los usuarios. Solo lectura para el administrador.</p>

      <form className="card" onSubmit={apply}>
        <label>Acción (inicio)<input value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} placeholder="parcel" /></label>
        <label>Entidad<input value={filters.entity} onChange={(e) => setFilters({ ...filters, entity: e.target.value })} placeholder="parcel" /></label>
        <label>Desde<input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></label>
        <label>Hasta<input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></label>
        <button type="submit" className="primary">Filtrar</button>
      </form>

      {audit.loading && <p>Cargando bitácora…</p>}
      {audit.error && <p className="error">{errorMessage(audit.error)}</p>}

      {audit.data && (
        <>
          <p className="muted">{audit.data.total} registros</p>
          <table className="table">
            <thead>
              <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>IP</th><th>Detalle</th></tr>
            </thead>
            <tbody>
              {audit.data.items.map((a) => (
                <tr key={a.id}>
                  <td>{a.createdAt ?? ''}</td>
                  <td>{a.userName ?? '—'}</td>
                  <td>{a.action}</td>
                  <td>{a.entity}{a.entityId ? ` · ${a.entityId.slice(0, 8)}` : ''}</td>
                  <td>{a.ip ?? ''}</td>
                  <td><code>{a.detail ? JSON.stringify(a.detail) : ''}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
