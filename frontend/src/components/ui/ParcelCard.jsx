import { Link } from 'react-router-dom'
import ParcelThumb from './ParcelThumb'
import { formatArea } from '@/utils/geo'

export default function ParcelCard({ parcel, onDelete }) {
  return (
    <div className="parcel-card">
      <Link to={`/parcels/${parcel.id}`} className="parcel-card-link">
        <ParcelThumb geometry={parcel.geometry} />
        <div className="card-overlay">
          <div>
            <strong>{parcel.name}</strong>
            <small>{formatArea(parcel.areaM2)}</small>
          </div>
          <span className="arrow-btn" aria-hidden="true">→</span>
        </div>
      </Link>
      {onDelete && (
        <button type="button" className="card-delete" onClick={() => onDelete(parcel.id)}>
          Eliminar
        </button>
      )}
    </div>
  )
}
