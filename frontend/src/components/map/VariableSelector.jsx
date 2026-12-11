// Controles de capa: selector de variable y capa de rutas de escurrimiento
export default function VariableSelector({ options, value, onChange, showFlow, onToggleFlow }) {
  return (
    <div className="map-controls">
      {options && (
        <label>
          Capa
          <select value={value} onChange={(e) => onChange(e.target.value)}>
            {options.map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {onToggleFlow && (
        <label className="check">
          <input type="checkbox" checked={showFlow} onChange={(e) => onToggleFlow(e.target.checked)} />
          Rutas de escurrimiento
        </label>
      )}
    </div>
  )
}
