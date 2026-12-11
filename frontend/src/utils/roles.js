export const ROLES = {
  admin: 'Administrador',
  technician: 'Técnico agrícola',
  analyst: 'Analista hidrológico',
  producer: 'Productor',
  viewer: 'Usuario de consulta',
}

// Espejo de los permisos del backend (app/security.py).
const PERMISSIONS = {
  admin: ['parcel:write', 'inputs:write', 'simulate', 'data:fetch', 'rain:write', 'reports', 'users:admin', 'audit:read', 'backups'],
  technician: ['parcel:write', 'inputs:write', 'simulate', 'reports'],
  analyst: ['simulate', 'reports'],
  producer: ['parcel:write', 'inputs:write', 'reports'],
  viewer: [],
}

export const can = (role, action) => PERMISSIONS[role]?.includes(action) ?? false
