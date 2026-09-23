import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Settings, Search, Sun, Moon, PanelLeftOpen, Compass } from 'lucide-react'
import { QuickAddInput } from '@/features/tasks'
import { useTheme } from '@/context/ThemeContext'
import { useSidebar } from '@/context/SidebarContext'
import { HeaderMiniTimer } from './HeaderMiniTimer'

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/tasks': 'Tasks',
  '/timer': 'Focus Timer',
  '/calendar': 'Calendar',
  '/subjects': 'Subjects',
  '/reviews': 'Reviews',
  '/goals': 'Goals',
  '/metrics': 'Metrics',
  '/settings': 'Settings',
}

export const Header: React.FC = () => {
  const location = useLocation()
  const title = routeTitles[location.pathname] || 'DeepFocus'
  const { theme, toggleTheme } = useTheme()
  const { isCollapsed, toggleSidebar } = useSidebar()

  const handleOpenPalette = () => {
    window.dispatchEvent(new CustomEvent('open-command-palette'))
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/90 px-4 backdrop-blur-md sm:px-6">
      {/* Mobile Brand / Page Title & Desktop Sidebar Toggle */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex md:hidden items-center gap-2">
          <Link
            to="/"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white"
          >
            <Compass className="h-4 w-4" />
          </Link>
          <span className="font-semibold text-slate-100 text-sm">DeepFocus</span>
          <span className="text-slate-600">/</span>
        </div>

        {/* Desktop Expand Sidebar button when collapsed */}
        {isCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <h2 className="text-sm font-semibold text-slate-200">{title}</h2>
      </div>

      {/* Center: Persistent Mini-Timer when active & Quick Add Inbox */}
      <div className="flex items-center gap-3">
        <HeaderMiniTimer />
        <div className="hidden md:block w-64 lg:w-72">
          <QuickAddInput />
        </div>
      </div>

      {/* Right Controls: Command Palette, Theme, Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Command Palette Trigger Button */}
        <button
          type="button"
          onClick={handleOpenPalette}
          className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200 transition cursor-pointer"
          title="Command Palette (Cmd+K / Ctrl+K)"
          aria-label="Open Command Palette"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <span className="hidden sm:inline text-xs text-slate-400">Search</span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-slate-700 bg-slate-800/80 px-1 py-0.2 text-[10px] font-mono text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Dark / Light Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme mode"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-indigo-400" />
          )}
        </button>

        <Link
          to="/settings"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition"
          title="Settings"
          aria-label="Settings"
        >
          <Settings className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  )
}
