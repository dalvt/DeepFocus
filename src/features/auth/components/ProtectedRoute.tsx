import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Compass, Loader2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100">
        <div className="relative flex items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-indigo-400">
            <Compass className="h-6 w-6" />
          </div>
          <Loader2 className="absolute -bottom-8 h-4 w-4 animate-spin text-indigo-400" />
        </div>
        <p className="mt-12 text-xs font-medium tracking-wider text-slate-400 uppercase">
          Authenticating DeepFocus...
        </p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
