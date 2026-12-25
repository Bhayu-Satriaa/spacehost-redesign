import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { apiFetch, apiPost, referralStorage, tokenStorage } from './api'
import type { AuthMethods, Branding, User } from './types'

interface LoginResult {
  token?: string
  mfa_required?: boolean
  mfa_token?: string
  user?: User
}

interface AuthContextValue {
  user: User | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  authMethods: AuthMethods | null
  branding: Branding | null
  login: (email: string, password: string, turnstileToken?: string | null) => Promise<LoginResult>
  register: (name: string, email: string, password: string, turnstileToken?: string | null) => Promise<LoginResult>
  verifyMfa: (mfaToken: string, code: string) => Promise<void>
  acceptToken: (token: string) => Promise<void>
  refreshUser: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [token, setToken] = useState<string | null>(() => tokenStorage.get())
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(tokenStorage.get()))
  const [authMethods, setAuthMethods] = useState<AuthMethods | null>(null)
  const [branding, setBranding] = useState<Branding | null>(null)

  const refreshUser = useCallback(async () => {
    const activeToken = tokenStorage.get()
    if (!activeToken) {
      setUser(null)
      setToken(null)
      setLoading(false)
      return
    }
    try {
      const me = await apiFetch<User | { user: User }>('/me')
      const resolved = 'user' in me && me.user ? me.user : (me as User)
      setUser(resolved)
      setToken(activeToken)
    } catch {
      tokenStorage.clear()
      setUser(null)
      setToken(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Capture referral code from ?ref=...
    const params = new URLSearchParams(window.location.search)
    const ref = params.get('ref')
    if (ref) referralStorage.set(ref)

    // Public branding & auth methods
    apiFetch<Branding>('/branding')
      .then((b) => setBranding(b))
      .catch(() => null)
    apiFetch<AuthMethods>('/auth/methods')
      .then((m) => setAuthMethods(m))
      .catch(() => setAuthMethods({ email_password: true, google: false, registration: true, turnstile_site_key: null }))

    void refreshUser()
  }, [refreshUser])

  const acceptToken = useCallback(
    async (nextToken: string) => {
      tokenStorage.set(nextToken)
      setToken(nextToken)
      setLoading(true)
      await refreshUser()
    },
    [refreshUser],
  )

  const login = useCallback(
    async (email: string, password: string, turnstileToken?: string | null) => {
      const res = await apiPost<LoginResult>('/auth/login', {
        email,
        password,
        ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
      })
      if (res.token) {
        await acceptToken(res.token)
      }
      return res
    },
    [acceptToken],
  )

  const register = useCallback(
    async (name: string, email: string, password: string, turnstileToken?: string | null) => {
      const res = await apiPost<LoginResult>('/auth/register', {
        name,
        email,
        password,
        ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        ...(referralStorage.get() ? { referral_code: referralStorage.get() } : {}),
      })
      referralStorage.clear()
      if (res.token) {
        await acceptToken(res.token)
      }
      return res
    },
    [acceptToken],
  )

  const verifyMfa = useCallback(
    async (mfaToken: string, code: string) => {
      const res = await apiPost<{ token: string }>('/auth/mfa/verify', {
        mfa_token: mfaToken,
        code,
      })
      if (res.token) {
        await acceptToken(res.token)
      }
    },
    [acceptToken],
  )

  const logout = useCallback(async () => {
    try {
      await apiPost('/auth/logout', {})
    } catch {
      // ignore network errors on logout
    }
    tokenStorage.clear()
    setToken(null)
    setUser(null)
    qc.clear()
  }, [qc])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        authMethods,
        branding,
        login,
        register,
        verifyMfa,
        acceptToken,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
