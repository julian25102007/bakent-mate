export const SOIL_TEXTURES = ['Arenoso', 'Franco arenoso', 'Franco', 'Franco arcilloso', 'Arcilloso']
export const HYDRO_GROUPS = ['A', 'B', 'C', 'D']

// Número de curva (CN) de referencia por cobertura y grupo hidrológico
export const CN_TABLE = {
  'Cultivo en hileras': { A: 72, B: 81, C: 88, D: 91 },
  'Cereales y granos pequeños': { A: 65, B: 76, C: 84, D: 88 },
  Pastizal: { A: 39, B: 61, C: 74, D: 80 },
  Bosque: { A: 30, B: 55, C: 70, D: 77 },
  'Suelo desnudo': { A: 77, B: 86, C: 91, D: 94 },
}
export const COVER_TYPES = Object.keys(CN_TABLE)

export const suggestCN = (type, group) => CN_TABLE[type]?.[group] ?? 78

// Escurrimiento directo (mm) por el método SCS-CN
export function scsRunoff(rainMm, cn) {
  const s = 25400 / cn - 254
  const ia = 0.2 * s
  return rainMm <= ia ? 0 : (rainMm - ia) ** 2 / (rainMm + 0.8 * s)
}

export const SOURCE_LABELS = { measured: 'Medido', estimated: 'Estimado' }
