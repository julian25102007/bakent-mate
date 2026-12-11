import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import useAsync from '@/hooks/useAsync'
import { listParcels } from '@/api/parcels'
import { ROLES } from '@/utils/roles'
import { formatArea } from '@/utils/geo'
import TopoLines from '@/components/ui/TopoLines'
import ParcelCard from '@/components/ui/ParcelCard'
import SiteFooter from '@/components/ui/SiteFooter'

export default function Dashboard() {
  const { user, can } = useAuth()
  const { data: parcels, loading } = useAsync(listParcels, [])
  const list = parcels ?? []
  const totalM2 = list.reduce((sum, p) => sum + p.areaM2, 0)

  return (
    <div className="home">
      <section className="hero">
        <TopoLines />
        <div className="hero-content">
          <p className="hero-hello">Hola, {user.name}</p>
          <h1>
            Vamos a entender el escurrimiento <strong>de tus parcelas.</strong>
          </h1>
          <div className="hero-actions">
            <Link to="/parcels" className="button primary big">
              Ver parcelas
            </Link>
            {can('parcel:write') && (
              <Link to="/parcels/new" className="button ghost big">
                Dibujar nueva parcela
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="stats-panel">
        <div className="stat">
          <strong>{loading ? '…' : list.length}</strong>
          <span>Parcelas</span>
        </div>
        <div className="stat">
          <strong>{loading ? '…' : formatArea(totalM2)}</strong>
          <span>Superficie total</span>
        </div>
        <div className="stat">
          <strong className="small">{ROLES[user.role]}</strong>
          <span>Tu rol</span>
        </div>
        <p className="stats-text">
          Dibuja una parcela, captura suelo, cobertura y lluvia, y simula el escurrimiento en 2D y 3D.
          {can('parcel:write') && (
            <>
              {' '}
              <Link to="/parcels/new">Crea tu parcela ahora.</Link>
            </>
          )}
        </p>
      </section>

      <section className="home-section">
        <p className="eyebrow">Parcelas</p>
        <div className="section-head">
          <h2>Parcelas recientes</h2>
          <Link to="/parcels">Ver todas →</Link>
        </div>
        {!loading && list.length === 0 && <p className="muted">Aún no hay parcelas registradas.</p>}
        <div className="parcel-grid">
          {list.slice(-4).reverse().map((p) => (
            <ParcelCard key={p.id} parcel={p} />
          ))}
        </div>
      </section>

      <section className="home-section">
        <h2>¿Qué quieres hacer?</h2>
        <div className="suggestions">
          <Link to="/parcels" className="suggestion">
            Consultar mapas, riesgo y reportes <span className="arrow-btn light">→</span>
          </Link>
          {can('parcel:write') ? (
            <Link to="/parcels/new" className="suggestion lime">
              Nueva parcela <span className="arrow-btn dark">→</span>
            </Link>
          ) : (
            <Link to="/parcels" className="suggestion lime">
              Ver parcelas <span className="arrow-btn dark">→</span>
            </Link>
          )}
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}
