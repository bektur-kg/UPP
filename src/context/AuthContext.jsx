import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
  getAllUsers,
} from '../api/auth.js'

const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  refreshUsers: () => [],
  updateProfile: async () => {},
  users: [],
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])

  useEffect(() => {
    setUser(getCurrentUser())
    setLoading(false)
    setUsers(getAllUsers())

    function handleAuthChange(event) {
      setUser(event.detail)
      setUsers(getAllUsers())
    }

    function handleProfileChange() {
      setUsers(getAllUsers())
    }

    window.addEventListener('upp:auth-change', handleAuthChange)
    window.addEventListener('upp:profile-change', handleProfileChange)
    return () => {
      window.removeEventListener('upp:auth-change', handleAuthChange)
      window.removeEventListener('upp:profile-change', handleProfileChange)
    }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    async login(credentials) {
      const result = await loginUser(credentials.email, credentials.password)
      setUser(result)
      return result
    },
    async register(payload) {
      const result = await registerUser(payload)
      setUser(result)
      return result
    },
    logout() {
      logoutUser()
      setUser(null)
    },
    async updateProfile(payload) {
      if (!user) throw new Error('not_authenticated')
      const next = await updateProfile(user.id, payload)
      setUser(next)
      setUsers(getAllUsers())
      return next
    },
    refreshUsers() {
      const nextUsers = getAllUsers()
      setUsers(nextUsers)
      return nextUsers
    },
    users,
  }), [user, loading, users])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
