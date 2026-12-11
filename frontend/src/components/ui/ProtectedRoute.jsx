import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

// Exige sesión y, opcionalmente, un permiso (action)
export default function ProtectedRoute({ action, children }) {
  const { user, can } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (action && !can(action)) {
    return (
      <div className="page">
        <h1>Sin permiso</h1>
        <p>Tu rol no tiene acceso a esta sección.</p>
      </div>
    )
  }
  return children
}
