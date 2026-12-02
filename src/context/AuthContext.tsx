import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from 'firebase/auth'
import { firebaseConfigured } from '../services/firebase'
import { observeAuth } from '../services/authService'
import { ensureProfile } from '../services/firestoreService'

type AuthContextValue = { user: User | null; loading: boolean; configured: boolean }
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(firebaseConfigured)

  useEffect(() => observeAuth((nextUser) => {
    setUser(nextUser)
    setLoading(false)
    if (nextUser) void ensureProfile(nextUser.uid, nextUser.displayName || nextUser.email?.split('@')[0] || 'Player', nextUser.email || '').catch(() => undefined)
  }), [])

  const value = useMemo(() => ({ user, loading, configured: firebaseConfigured }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
