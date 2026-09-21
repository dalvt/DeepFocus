import React, { useState, useEffect } from 'react'
import { WifiOff, Wifi, RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'

export const OfflineIndicator: React.FC = () => {
  const queryClient = useQueryClient()
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [showBackOnlineToast, setShowBackOnlineToast] = useState(false)
  const [queuedMutationsCount, setQueuedMutationsCount] = useState(0)

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      setShowBackOnlineToast(true)

      // Resume queued/paused mutations and refresh queries
      queryClient.resumePausedMutations().then(() => {
        queryClient.invalidateQueries()
      })

      const timer = setTimeout(() => {
        setShowBackOnlineToast(false)
      }, 4000)

      return () => clearTimeout(timer)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowBackOnlineToast(false)

      // Check queued mutations
      const paused = queryClient
        .getMutationCache()
        .getAll()
        .filter((m) => m.state.isPaused)
      setQueuedMutationsCount(paused.length)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [queryClient])

  if (isOnline && !showBackOnlineToast) {
    return null
  }

  return (
    <div className="fixed bottom-16 md:bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
      {!isOnline ? (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
            <WifiOff className="h-3.5 w-3.5" />
          </span>
          <div className="text-xs">
            <span className="font-semibold text-white block">Offline Mode</span>
            <span className="text-[11px] text-amber-300/90">
              {queuedMutationsCount > 0
                ? `${queuedMutationsCount} actions queued • Will sync when connected`
                : 'Changes saved locally • Will sync when connected'}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
            <Wifi className="h-3.5 w-3.5" />
          </span>
          <div className="text-xs">
            <span className="font-semibold text-white flex items-center gap-1.5">
              Back Online
              <RefreshCw className="h-3 w-3 text-emerald-400 animate-spin" />
            </span>
            <span className="text-[11px] text-emerald-300/90">Study data synchronized</span>
          </div>
        </div>
      )}
    </div>
  )
}
