import { createContext, useCallback, useContext, useState } from 'react'

const AuthContext = createContext(null)
const storageKey = 'medislot-auth'
const apiUrl = import.meta.env.VITE_API_URL

function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(storageKey))
    return session?.user && session?.token ? session : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const user = session?.user ?? null
  const token = session?.token ?? null
  const role = user?.role ?? null

  async function login(email, password) {
    const response = await fetch(`${apiUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const result = await response.json()

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Unable to sign in. Please try again.')
    }

    const nextSession = { user: result.data.user, token: result.data.token }
    localStorage.setItem(storageKey, JSON.stringify(nextSession))
    setSession(nextSession)
  }

  const logout = useCallback(() => {
    localStorage.removeItem(storageKey)
    setSession(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
