// Líneas tipo curvas de nivel, decorativas, para los encabezados oscuros
export default function TopoLines() {
  return (
    <svg className="topo" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M-50 ${40 + i * 44} C 150 ${i * 26} 300 ${150 + i * 18} 450 ${90 + i * 34} S 700 ${30 + i * 40} 850 ${100 + i * 30}`} />
      ))}
    </svg>
  )
}
