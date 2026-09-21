import React from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  BookOpen,
  CheckSquare,
  Timer,
  BarChart3,
  Target,
  Settings,
  Sparkles,
  Flame,
  Brain,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

import { useAuth } from '@/features/auth'
import { useReviewItemsQuery, isItemDue } from '@/features/reviews'
import { useSidebar } from '@/context/SidebarContext'

interface NavItem {
  name: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const primaryNavItems: NavItem[] = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard },
  { name: 'Tasks', to: '/tasks', icon: CheckSquare },
  { name: 'Timer', to: '/timer', icon: Timer },
  { name: 'Calendar', to: '/calendar', icon: CalendarDays },
  { name: 'Subjects', to: '/subjects', icon: BookOpen },
  { name: 'Reviews', to: '/reviews', icon: Brain },
  { name: 'Goals', to: '/goals', icon: Target },
  { name: 'Metrics', to: '/metrics', icon: BarChart3 },
]

export const Sidebar: React.FC = () => {
  const { user } = useAuth()
  const { isCollapsed, toggleSidebar } = useSidebar()
  const { data: reviewItems = [] } = useReviewItemsQuery()
  const dueReviewsCount = reviewItems.filter((i) => isItemDue(i.next_review_date)).length

  return (
    <aside
      className={`hidden sticky top-0 h-screen flex-col border-r border-slate-800/80 bg-slate-950/95 transition-all duration-300 ease-in-out md:flex shrink-0 ${
        isCollapsed ? 'w-20 px-2 py-4 items-center' : 'w-64 lg:w-72 p-4'
      }`}
    >
      {/* Brand Header */}
      {isCollapsed ? (
        <div className="flex flex-col items-center gap-3 w-full">
          <Link
            to="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25 transition-transform duration-200 hover:scale-105"
            title="DeepFocus Home"
            aria-label="DeepFocus Home"
          >
            <Sparkles className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-900 hover:text-slate-100 transition cursor-pointer"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between px-3 py-2">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25 transition-transform duration-200 group-hover:scale-105">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block">DeepFocus</span>
              <span className="text-[11px] font-medium text-indigo-400 block tracking-wider uppercase">
                Study Organizer
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-900 hover:text-slate-100 transition cursor-pointer"
            title="Collapse sidebar (Ctrl+B)"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Daily Streak Card */}
      {isCollapsed ? (
        <div
          className="mt-4 flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 to-slate-900/60 text-amber-400 cursor-default"
          title="5 Day Streak: 18.5 hrs logged this week 🔥"
        >
          <Flame className="h-5 w-5" />
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 to-slate-900/60 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                <Flame className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-200">5 Day Streak</p>
                <p className="text-[11px] text-slate-400">18.5 hrs logged this week</p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-400">🔥</span>
          </div>
        </div>
      )}

      {/* Main Navigation */}
      <div className={`mt-5 flex-1 w-full space-y-1 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
        {!isCollapsed && (
          <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Menu
          </p>
        )}
        <nav className={`space-y-1 w-full ${isCollapsed ? 'flex flex-col items-center mt-1' : 'mt-2'}`}>
          {primaryNavItems.map((item) => {
            const Icon = item.icon
            if (isCollapsed) {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={item.name}
                  aria-label={item.name}
                  className={({ isActive }) =>
                    `relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 ${
                      isActive
                        ? 'bg-indigo-600/20 text-indigo-300 font-semibold border border-indigo-500/30 shadow-sm'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-5 w-5 transition-colors ${
                          isActive ? 'text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      {item.to === '/reviews' && dueReviewsCount > 0 ? (
                        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-slate-950 shadow ring-2 ring-slate-950 animate-pulse">
                          {dueReviewsCount > 9 ? '9+' : dueReviewsCount}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              )
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-indigo-600/15 text-indigo-300 font-semibold border border-indigo-500/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 transition-colors ${
                          isActive ? 'text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {item.to === '/reviews' && dueReviewsCount > 0 ? (
                      <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300 animate-pulse">
                        {dueReviewsCount}
                      </span>
                    ) : item.badge ? (
                      <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                        {item.badge}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      {/* Quick Launch Focus Button */}
      {isCollapsed ? (
        <div className="my-3 flex justify-center w-full">
          <Link
            to="/timer"
            title="Quick Focus Session"
            aria-label="Quick Focus Session"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/30 transition duration-150 hover:from-indigo-500 hover:to-indigo-400"
          >
            <Timer className="h-5 w-5" />
          </Link>
        </div>
      ) : (
        <div className="my-4">
          <Link
            to="/timer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-2.5 text-sm font-medium text-white shadow-md shadow-indigo-600/30 transition duration-150 hover:from-indigo-500 hover:to-indigo-400"
          >
            <Timer className="h-4 w-4" />
            <span>Quick Focus Session</span>
          </Link>
        </div>
      )}

      {/* Footer / Profile & Settings */}
      {isCollapsed ? (
        <div className="border-t border-slate-800/80 pt-3 w-full flex justify-center">
          <NavLink
            to="/settings"
            title={user?.email || 'Settings'}
            aria-label="Settings"
            className={({ isActive }) =>
              `flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                isActive
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
              }`
            }
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/30 text-xs font-bold text-indigo-300 border border-indigo-500/30">
              {user?.email ? user.email.charAt(0).toUpperCase() : 'S'}
            </div>
          </NavLink>
        </div>
      ) : (
        <div className="border-t border-slate-800/80 pt-3">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent'
              }`
            }
          >
            <div className="flex items-center gap-2.5 truncate">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600/30 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                {user?.email ? user.email.charAt(0).toUpperCase() : 'S'}
              </div>
              <div className="truncate text-left">
                <p className="truncate text-xs font-medium text-slate-200">
                  {user?.email || 'Settings'}
                </p>
              </div>
            </div>
            <Settings className="h-4 w-4 shrink-0 text-slate-400" />
          </NavLink>
        </div>
      )}
    </aside>
  )
}
