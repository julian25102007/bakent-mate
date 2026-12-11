import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listParcels, deleteParcel } from '@/api/parcels'
import { useAuth } from '@/context/AuthContext'
import ParcelCard from '@/components/ui/ParcelCard'
import SiteFooter from '@/components/ui/SiteFooter'

export default function Parcels() {
  const { can } = useAuth()
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listParcels()
      .then(setParcels)
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta parcela y sus simulaciones?')) return
    await deleteParcel(id)
    setParcels((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <div className="home">
      <div className="home-section">
        <p className="eyebrow">Parcelas</p>
        <div className="section-head">
          <h2>Todas las parcelas</h2>
          {can('parcel:write') && (
            <Link to="/parcels/new" className="button primary">
              Nueva parcela
            </Link>
          )}
        </div>

        {loading && <p>Cargando…</p>}
        {!loading && parcels.length === 0 && <p className="muted">Aún no hay parcelas.{can('parcel:write') ? ' Crea la primera.' : ''}</p>}

        <div className="parcel-grid">
          {parcels.map((p) => (
            <ParcelCard key={p.id} parcel={p} onDelete={can('parcel:write') ? handleDelete : undefined} />
          ))}
        </div>
      </div>
      <SiteFooter />
    </div>
  )
}
