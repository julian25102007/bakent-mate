import { useState } from 'react'

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function SourceSelect({ value, onChange }) {
  return (
    <Field label="Origen del dato">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="measured">Medido</option>
        <option value="estimated">Estimado</option>
      </select>
    </Field>
  )
}

export default function FormCard({ title, onSubmit, disabled, children }) {
  const [status, setStatus] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('saving')
    try {
      await onSubmit()
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h3>{title}</h3>
      <fieldset disabled={disabled}>{children}</fieldset>
      {disabled ? (
        <small className="muted">Tu rol no permite editar estos datos.</small>
      ) : (
        <div className="form-actions">
          <button type="submit" className="primary" disabled={status === 'saving'}>
            {status === 'saving' ? 'Guardando…' : 'Guardar'}
          </button>
          {status === 'saved' && <span className="ok">Guardado</span>}
          {status === 'error' && <span className="error">No se pudo guardar</span>}
        </div>
      )}
    </form>
  )
}
