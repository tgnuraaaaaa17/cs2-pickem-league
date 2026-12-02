import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { user, loading } = useAuth()

  if (loading) return <div className="page-loader" role="status">Checking your session…</div>
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />
}
