import { createContext, useState, useEffect } from 'react'
import { api } from '../services/api'
import { toast } from '../components/ui/Toast'

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for stored auth on mount
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const storedAuth = localStorage.getItem('mba_admin_auth')
    if (storedAuth) {
      try {
        const authData = JSON.parse(storedAuth)
        if (authData.token) {
          // Verify token with backend
          const response = await api.auth.getMe()
          if (response.success) {
            setUser(response.data)
            setIsAuthenticated(true)
          } else {
            localStorage.removeItem('mba_admin_auth')
          }
        }
      } catch (e) {
        localStorage.removeItem('mba_admin_auth')
      }
    }
    setIsLoading(false)
  }

  const login = async (email, password) => {
    try {
      const response = await api.auth.login(email, password)

      if (response.success) {
        const { admin, token } = response.data

        setUser(admin)
        setIsAuthenticated(true)
        localStorage.setItem('mba_admin_auth', JSON.stringify({ user: admin, token }))

        toast.success(`Welcome back, ${admin.name}!`)
        return { success: true }
      }
    } catch (error) {
      toast.error(error.message || 'Login failed')
      return { success: false, error: error.message }
    }
  }

  const logout = async () => {
    try {
      await api.auth.logout()
    } catch (e) {
      // Ignore logout errors
    }

    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem('mba_admin_auth')
    toast.success('Logged out successfully')
  }

  const updateProfile = async (data) => {
    try {
      const response = await api.auth.updateProfile(data)

      if (response.success) {
        const updatedUser = { ...user, ...response.data }
        setUser(updatedUser)

        const stored = JSON.parse(localStorage.getItem('mba_admin_auth'))
        stored.user = updatedUser
        localStorage.setItem('mba_admin_auth', JSON.stringify(stored))

        toast.success('Profile updated successfully')
        return { success: true }
      }
    } catch (error) {
      toast.error(error.message || 'Failed to update profile')
      return { success: false, error: error.message }
    }
  }

  const changePassword = async (newPassword) => {
    try {
      const response = await api.auth.changePassword(newPassword)

      if (response.success) {
        // Update token
        if (response.data.token) {
          const stored = JSON.parse(localStorage.getItem('mba_admin_auth'))
          stored.token = response.data.token
          localStorage.setItem('mba_admin_auth', JSON.stringify(stored))
        }

        toast.success('Password changed successfully')
        return { success: true }
      }
    } catch (error) {
      toast.error(error.message || 'Failed to change password')
      return { success: false, error: error.message }
    }
  }

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    updateProfile,
    changePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
