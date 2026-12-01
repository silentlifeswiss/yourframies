import React, { createContext, useContext, useState, useEffect } from 'react'
import { Address, User } from '../types'
import { api } from '../services/api'

interface AuthContextType {
  user: User | null
  addresses: Address[]
  isAuthenticated: boolean
  isAdmin: boolean
  sendEmailCode: (
    email: string,
    purpose?: 'login' | 'register'
  ) => Promise<{ success: boolean; message?: string; challengeToken?: string; codePreview?: string }>
  verifyEmailCodeAndLogin: (
    email: string,
    code: string,
    challengeToken?: string
  ) => Promise<{ success: boolean; message?: string; user?: User }>
  verifyEmailCodeAndRegister: (payload: {
    name: string
    email: string
    phone?: string
    code: string
    challengeToken?: string
  }) => Promise<{ success: boolean; message?: string; user?: User }>
  login: (email: string, password?: string) => Promise<{ success: boolean; message?: string }>
  register: (name: string, email: string, phone: string, password?: string) => Promise<{ success: boolean; message?: string }>
  logout: () => void
  addAddress: (address: Address) => void
  deleteAddress: (id: string) => void
  setDefaultAddress: (id: string) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const USER_STORAGE_KEY = 'yourframies_user'
const ADDR_STORAGE_KEY = 'yourframies_addresses'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY)
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const [addresses, setAddresses] = useState<Address[]>(() => {
    try {
      const stored = localStorage.getItem(ADDR_STORAGE_KEY)
      return stored
        ? JSON.parse(stored)
        : [
            {
              id: 'addr-default',
              fullName: 'Shaurya Prakash',
              phone: '9876543210',
              addressLine1: 'B-402, Skyline Residency, Outer Ring Road',
              addressLine2: 'Near Bellandur Flyover',
              landmark: 'Opposite Ecospace Tech Park',
              city: 'Bengaluru',
              state: 'Karnataka',
              pincode: '560103',
              isDefault: true,
            },
          ]
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
      } else {
        localStorage.removeItem(USER_STORAGE_KEY)
      }
    } catch {
      // Ignore
    }
  }, [user])

  useEffect(() => {
    try {
      localStorage.setItem(ADDR_STORAGE_KEY, JSON.stringify(addresses))
    } catch {
      // Ignore
    }
  }, [addresses])

  const sendEmailCode = async (email: string, purpose: 'login' | 'register' = 'login') => {
    const cleanEmail = email.trim().toLowerCase()
    try {
      const res = await api.sendEmailCode(cleanEmail, purpose)
      return res
    } catch {
      return {
        success: false,
        message: 'Unable to reach email verification service. Please try again.',
      }
    }
  }

  const verifyEmailCodeAndLogin = async (email: string, code: string, challengeToken?: string) => {
    try {
      const res = await api.verifyEmailCode({ email, code, purpose: 'login', challengeToken })
      if (res.success && res.user) {
        setUser(res.user)
        const jwt = res.token || `jwt-${res.user.id}`
        localStorage.setItem('yourframies_jwt', jwt)
        return { success: true, user: res.user }
      }
      return { success: false, message: res.message || 'Verification failed' }
    } catch {
      return { success: false, message: 'Verification service unavailable. Please try again.' }
    }
  }

  const verifyEmailCodeAndRegister = async (payload: {
    name: string
    email: string
    phone?: string
    code: string
    challengeToken?: string
  }) => {
    try {
      const res = await api.verifyEmailCode({
        email: payload.email,
        code: payload.code,
        name: payload.name,
        phone: payload.phone,
        purpose: 'register',
        challengeToken: payload.challengeToken,
      })
      if (res.success && res.user) {
        setUser(res.user)
        const jwt = res.token || `jwt-${res.user.id}`
        localStorage.setItem('yourframies_jwt', jwt)
        return { success: true, user: res.user }
      }
      return { success: false, message: res.message || 'Email verification failed' }
    } catch {
      return { success: false, message: 'Registration service unavailable. Please try again.' }
    }
  }

  const login = async (email: string, _password?: string) => {
    const cleanEmail = email.trim().toLowerCase()

    // Standard Customer Account (Admin auth is isolated in AdminAuthContext)
    const customerUser: User = {
      id: `usr-${Date.now()}`,
      name: cleanEmail.split('@')[0].toUpperCase(),
      email: cleanEmail,
      phone: '9876543210',
      role: 'CUSTOMER',
      isPhoneVerified: true,
      createdAt: new Date().toISOString(),
    }
    setUser(customerUser)
    localStorage.setItem('yourframies_jwt', `jwt-${customerUser.id}`)
    return { success: true }
  }

  const register = async (name: string, email: string, phone: string) => {
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name,
      email: email.trim().toLowerCase(),
      phone,
      role: 'CUSTOMER',
      isPhoneVerified: true,
      createdAt: new Date().toISOString(),
    }
    setUser(newUser)
    localStorage.setItem('yourframies_jwt', `jwt-${newUser.id}`)
    return { success: true }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(USER_STORAGE_KEY)
    localStorage.removeItem('yourframies_jwt')
  }

  const addAddress = (address: Address) => {
    const newAddr: Address = {
      ...address,
      id: `addr-${Date.now()}`,
      isDefault: addresses.length === 0,
    }
    setAddresses((prev) => [...prev, newAddr])
  }

  const deleteAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id))
  }

  const setDefaultAddress = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }))
    )
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        addresses,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
        sendEmailCode,
        verifyEmailCodeAndLogin,
        verifyEmailCodeAndRegister,
        login,
        register,
        logout,
        addAddress,
        deleteAddress,
        setDefaultAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
