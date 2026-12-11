// Convierte el error de la API en un texto legible (el backend responde con { detail }).
export function errorMessage(err) {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join('; ')
  if (err?.response?.status === 403) return 'No tienes permiso para esta acción.'
  return err?.message ?? 'Ocurrió un error.'
}
