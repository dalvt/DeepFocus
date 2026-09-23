import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Sparkles, BarChart3, Settings, Target, Search, Sun, Moon, PanelLeftOpen } from 'lucide-react'
import { QuickAddInput } from '@/features/tasks'
import { useTheme } from '@/context/ThemeContext'
import { useSidebar } from '@/context/SidebarContext'
import { HeaderMiniTimer } from './HeaderMiniTimer'

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/tasks': 'Tasks & Assignments',
  '/timer': 'Focus Timer',
  '/calendar': 'Study Calendar',
  '/subjects': 'Subjects & Courses',
  '/reviews': 'Spaced Repetition & Reviews',
  '/goals': 'Milestones & Goals',
  '/metrics': 'Study Analytics',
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
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Mobile Brand / Page Title & Desktop Sidebar Toggle */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex md:hidden items-center gap-2">
          <Link
            to="/"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
          >
            <Sparkles className="h-4 w-4" />
          </Link>
          <span className="font-bold text-slate-100 text-sm">DeepFocus</span>
          <span className="text-slate-600">/</span>
        </div>

        {/* Desktop Expand Sidebar button when collapsed */}
        {isCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden md:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <h2 className="text-base font-semibold text-slate-200 sm:text-lg">{title}</h2>
      </div>

      {/* Mini-Timer Persistent Widget */}
      <HeaderMiniTimer />

      {/* Global Quick Add Inbox - Always Accessible */}
      <div className="flex-1 max-w-sm mx-auto hidden sm:block">
        <QuickAddInput />
      </div>

      {/* Quick Navigation Shortcuts, Palette & Theme Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="block sm:hidden max-w-[130px]">
          <QuickAddInput />
        </div>

        {/* Command Palette Trigger Button */}
        <button
          type="button"
          onClick={handleOpenPalette}
          className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer"
          title="Command Palette (Cmd+K / Ctrl+K)"
          aria-label="Open Command Palette"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <span className="hidden lg:inline text-[11px] text-slate-400">Search</span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-slate-700 bg-slate-800/80 px-1 py-0.2 text-[10px] font-mono text-slate-300">
            ⌘K
          </kbd>
        </button>

        {/* Dark / Light Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition cursor-pointer"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme mode"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-400" />
          )}
        </button>

        <Link
          to="/goals"
          className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition"
          title="Goals"
          aria-label="Goals"
        >
          <Target className="h-4 w-4" />
        </Link>
        <Link
          to="/metrics"
          className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition"
          title="Metrics"
          aria-label="Metrics"
        >
          <BarChart3 className="h-4 w-4" />
        </Link>
        <Link
          to="/settings"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-slate-100 transition"
          title="Settings"
          aria-label="Settings"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>
    </header>
  )
}
