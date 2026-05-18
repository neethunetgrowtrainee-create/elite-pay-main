import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { z } from 'zod'
import { authApi, authSessionStorage, type EliteApiError } from '@/services/api'

// Centralized User Schema
export const UserSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  full_name: z.string().optional(),
  username: z.string().optional(),
  email: z.string().email().optional(),
  role: z.string().optional(),
  avatar_url: z.string().optional(),
  platform_name: z.string().optional(),
  platform_id: z.string().optional(),
})

export type UserType = z.infer<typeof UserSchema>

interface AuthState {
  user: UserType | null
  token: string | null
  refreshToken: string | null
  deviceId: string | null
  platformId: string | null
  apiKey: string | null
  platformSecret: string | null
  isLoading: boolean
  isAuthenticated: boolean
}

interface AuthContextType extends AuthState {
  login: (data: any) => void
  logout: () => void
  updateUser: (data: Partial<UserType>) => void
  refreshUserData: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const STORAGE_KEYS = {
  TOKEN: authSessionStorage.keys.TOKEN,
  REFRESH_TOKEN: authSessionStorage.keys.REFRESH_TOKEN,
  DEVICE_ID: authSessionStorage.keys.DEVICE_ID,
  USER: authSessionStorage.keys.USER,
  PLATFORM_ID: authSessionStorage.keys.PLATFORM_ID,
  API_KEY: authSessionStorage.keys.API_KEY,
  SECRET: authSessionStorage.keys.SECRET,
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem(STORAGE_KEYS.TOKEN),
    refreshToken: localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
    deviceId: localStorage.getItem(STORAGE_KEYS.DEVICE_ID),
    platformId: localStorage.getItem(STORAGE_KEYS.PLATFORM_ID),
    apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY),
    platformSecret: localStorage.getItem(STORAGE_KEYS.SECRET),
    isLoading: true,
    isAuthenticated: !!localStorage.getItem(STORAGE_KEYS.TOKEN),
  })

  // Initialize and validate session
  useEffect(() => {
    const initSession = async () => {
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER)
      if (storedUser && state.token) {
        try {
          const parsed = JSON.parse(storedUser)
          const validUser = UserSchema.parse(parsed)
          setState(prev => ({ ...prev, user: validUser, isLoading: false }))
        } catch (e) {
          console.warn('[AuthContext] Session invalid or corrupted', e)
          logout()
        }
      } else {
        setState(prev => ({ ...prev, isLoading: false }))
      }
    }
    initSession()
  }, [])

  const login = useCallback((data: any) => {
    const { access_token, refresh_token, device_id, user, platform } = data

    authSessionStorage.setSession({
      access_token,
      refresh_token,
      device_id,
      user,
      platform,
    })

    setState({
      token: access_token,
      refreshToken: refresh_token || null,
      deviceId: device_id || null,
      user: user || null,
      platformId: platform?.platform_id || null,
      apiKey: platform?.api_key || null,
      platformSecret: platform?.secret_key_raw || null,
      isLoading: false,
      isAuthenticated: true,
    })
  }, [])

  const logout = useCallback(() => {
    authSessionStorage.clearSession()
    setState({
      user: null,
      token: null,
      refreshToken: null,
      deviceId: null,
      platformId: null,
      apiKey: null,
      platformSecret: null,
      isLoading: false,
      isAuthenticated: false,
    })
  }, [])

  const updateUser = useCallback((data: Partial<UserType>) => {
    setState(prev => {
      const newUser = prev.user ? { ...prev.user, ...data } : (data as UserType)
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(newUser))
      return { ...prev, user: newUser }
    })
  }, [])

  const refreshUserData = async () => {
    // Implement /me call if needed
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser, refreshUserData }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
