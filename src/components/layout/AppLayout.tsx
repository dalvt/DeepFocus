import React, { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { Header } from './Header'
import { OfflineIndicator } from '@/components/common/OfflineIndicator'
import { CommandPalette } from '@/components/common/CommandPalette'
import { PageLoadingFallback } from '@/components/common/PageLoadingFallback'

export const AppLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-x-hidden min-w-0">
        <Header />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          <Suspense fallback={<PageLoadingFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation */}
      <BottomNav />

      {/* Global Command Palette (Cmd+K / Ctrl+K) */}
      <CommandPalette />

      {/* Non-intrusive Offline Indicator & Sync status */}
      <OfflineIndicator />
    </div>
  )
}
