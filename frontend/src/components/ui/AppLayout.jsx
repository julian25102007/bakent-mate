import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ROLES, can } from '@/utils/roles'
import Logo from './Logo'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const role = user?.role

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <Link to="/" className="brand">
          <Logo />
        </Link>
        <nav>
          <NavLink to="/" end>
            Inicio
          </NavLink>
          <NavLink to="/parcels">Parcelas</NavLink>
          {can(role, 'rain:write') && <NavLink to="/rain">Lluvia</NavLink>}
          {can(role, 'users:admin') && <NavLink to="/users">Usuarios</NavLink>}
          {can(role, 'audit:read') && <NavLink to="/audit">Auditoría</NavLink>}
          {can(role, 'backups') && <NavLink to="/backups">Respaldos</NavLink>}
        </nav>
        <div className="user-box">
          <span className="user-info">
            <strong>{user?.name}</strong>
            <small>{ROLES[user?.role]}</small>
          </span>
          <button type="button" className="outline" onClick={handleLogout}>
            Salir →
          </button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
