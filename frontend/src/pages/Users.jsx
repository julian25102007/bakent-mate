import { useState } from 'react'
import useAsync from '@/hooks/useAsync'
import { listUsers, createUser, updateUser, setUserRole } from '@/api/users'
import { ROLES } from '@/utils/roles'
import { errorMessage } from '@/utils/errors'

const EMPTY = { name: '', email: '', password: '', role: 'viewer' }

export default function Users() {
  const [tick, setTick] = useState(0)
  const users = useAsync(() => listUsers(), [tick])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const refresh = () => setTick((t) => t + 1)

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createUser(form)
      setForm(EMPTY)
      refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleRole = async (id, role) => {
    setError(null)
    try {
      await setUserRole(id, role)
      refresh()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const handleToggle = async (u) => {
    setError(null)
    try {
      await updateUser(u.id, { isActive: !u.isActive })
      refresh()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="page">
      <h1>Usuarios</h1>
      <p className="muted">Cuentas guardadas en la base de datos. Solo el administrador puede gestionarlas.</p>

      <form className="card" onSubmit={handleCreate}>
        <h2>Nuevo usuario</h2>
        <label>
          Nombre
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label>
          Correo
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>
          Contraseña (mínimo 8)
          <input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <label>
          Rol
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {Object.entries(ROLES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="primary" disabled={saving}>{saving ? 'Guardando…' : 'Crear usuario'}</button>
      </form>

      {error && <p className="error">{error}</p>}
      {users.error && <p className="error">{errorMessage(users.error)}</p>}
      {users.loading && <p>Cargando usuarios…</p>}

      {users.data && (
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {users.data.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} onChange={(e) => handleRole(u.id, e.target.value)}>
                    {Object.entries(ROLES).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </td>
                <td>{u.isActive ? 'Activo' : 'Desactivado'}</td>
                <td>
                  <button type="button" className="outline" onClick={() => handleToggle(u)}>
                    {u.isActive ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
