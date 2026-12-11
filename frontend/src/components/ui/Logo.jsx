export default function Logo({ light = false }) {
  return (
    <span className={`logo ${light ? 'light' : ''}`}>
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="#3a4830" stroke="#c9f35b" strokeWidth="1.5" />
        <path d="M16 6c4 5 6.5 8.3 6.5 11.3A6.5 6.5 0 0 1 9.5 17.3C9.5 14.3 12 11 16 6Z" fill="#c9f35b" />
      </svg>
      <span>
        <strong>Escurrimiento</strong>
        <small>análisis hidrológico</small>
      </span>
    </span>
  )
}
