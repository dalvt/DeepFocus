import React from 'react'
import { Loader2 } from 'lucide-react'

export const PageLoadingFallback: React.FC = () => {
  return (
    <div className="relative min-h-[60vh] w-full flex flex-col items-center justify-center">
      {/* Top progress bar shimmer */}
      <div className="fixed top-0 left-0 right-0 h-0.5 z-50 overflow-hidden bg-slate-900">
        <div className="h-full bg-indigo-500 animate-loading-bar" />
      </div>

      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
        <span className="text-xs font-medium text-slate-500 font-mono tracking-wider uppercase">
          Loading...
        </span>
      </div>
    </div>
  )
}
