import { createContext, useContext, useState, type ReactNode } from 'react'
import { loginAdmin, logoutAdmin, setToken, clearToken, getToken } from '../api'

interface AuthContextType {
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  login: async () => false,
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getToken())

  const login = async (username: string, password: string): Promise<boolean> => {
    const res = await loginAdmin(username, password)
    if (res.success && res.token) {
      setToken(res.token)
      setIsAuthenticated(true)
      return true
    }
    return false
  }

  const logout = () => {
    logoutAdmin()
    clearToken()
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
