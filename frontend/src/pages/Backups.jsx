import { useState } from 'react'
import useAsync from '@/hooks/useAsync'
import { listBackups, createBackup } from '@/api/backups'
import { errorMessage } from '@/utils/errors'

export default function Backups() {
  const [tick, setTick] = useState(0)
  const backups = useAsync(() => listBackups(), [tick])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const handleCreate = async () => {
    setBusy(true)
    setError(null)
    try {
      await createBackup()
      setTick((t) => t + 1)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <h1>Respaldos</h1>
      <p className="muted">Copias de la base de datos y de los archivos del sistema.</p>
      <button type="button" className="primary" onClick={handleCreate} disabled={busy}>
        {busy ? 'Creando respaldo…' : 'Crear respaldo ahora'}
      </button>
      {error && <p className="error">{error}</p>}
      {backups.loading && <p>Cargando respaldos…</p>}
      {backups.error && <p className="error">{errorMessage(backups.error)}</p>}
      {backups.data && (
        <table className="table">
          <thead>
            <tr><th>Archivo</th><th>Tamaño</th><th>Creado</th></tr>
          </thead>
          <tbody>
            {backups.data.map((b, i) => (
              <tr key={b.name ?? b.file ?? i}>
                <td>{b.name ?? b.file ?? '—'}</td>
                <td>{b.sizeBytes ? `${(b.sizeBytes / 1024 / 1024).toFixed(2)} MB` : ''}</td>
                <td>{b.createdAt ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
