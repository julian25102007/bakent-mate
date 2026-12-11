// Único lugar que conoce el formato de la malla (hoy JSON; si pasa a binario, solo cambia este archivo).
export function loadMesh(raw) {
  if (!raw || !Array.isArray(raw.values) || raw.values.length !== raw.width * raw.height) {
    throw new Error('Malla de elevación inválida')
  }
  const valid = raw.values.filter((v) => v !== null)
  const min = raw.min ?? Math.min(...valid)
  const max = raw.max ?? Math.max(...valid)
  return { ...raw, min, max, values: Float32Array.from(raw.values, (v) => v ?? min) }
}
