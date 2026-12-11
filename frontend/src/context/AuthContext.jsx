import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { login as apiLogin } from '@/api/auth'
import { can as canRole } from '@/utils/roles'

const AuthContext = createContext(null)

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const login = useCallback(async (email, password) => {
    const { token, user: loggedUser } = await apiLogin(email, password)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(loggedUser))
    setUser(loggedUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  const can = useCallback((action) => canRole(user?.role, action), [user])

  const value = useMemo(() => ({ user, login, logout, can }), [user, login, logout, can])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
