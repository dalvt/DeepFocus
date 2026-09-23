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
  Brain,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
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
      className={`hidden sticky top-0 h-screen flex-col border-r border-slate-800/80 bg-slate-950 transition-all duration-200 ease-in-out md:flex shrink-0 ${
        isCollapsed ? 'w-16 px-2 py-4 items-center' : 'w-56 lg:w-60 p-3'
      }`}
    >
      {/* Brand Header */}
      {isCollapsed ? (
        <div className="flex flex-col items-center gap-3 w-full">
          <Link
            to="/"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-500"
            title="DeepFocus Home"
            aria-label="DeepFocus Home"
          >
            <Compass className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between px-2 py-1.5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Compass className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">DeepFocus</span>
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
            title="Collapse sidebar (Ctrl+B)"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Navigation */}
      <div className={`mt-4 flex-1 w-full space-y-0.5 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
        <nav className={`space-y-0.5 w-full ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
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
                    `relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      isActive
                        ? 'bg-slate-800 text-white font-medium'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-4 w-4 transition-colors ${
                          isActive ? 'text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      {item.to === '/reviews' && dueReviewsCount > 0 ? (
                        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-slate-950 ring-2 ring-slate-950">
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
                  `flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-800/90 text-white font-semibold'
                      : 'text-slate-400 hover:bg-slate-900/80 hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 transition-colors ${
                          isActive ? 'text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {item.to === '/reviews' && dueReviewsCount > 0 ? (
                      <span className="rounded-full bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-amber-300">
                        {dueReviewsCount}
                      </span>
                    ) : item.badge ? (
                      <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-medium text-slate-400">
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

      {/* Footer / Profile & Settings */}
      {isCollapsed ? (
        <div className="border-t border-slate-800/80 pt-3 w-full flex justify-center">
          <NavLink
            to="/settings"
            title={user?.email || 'Settings'}
            aria-label="Settings"
            className={({ isActive }) =>
              `flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`
            }
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-[11px] font-semibold text-slate-300 border border-slate-700">
              {user?.email ? user.email.charAt(0).toUpperCase() : 'S'}
            </div>
          </NavLink>
        </div>
      ) : (
        <div className="border-t border-slate-800/80 pt-2.5">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800/80 text-white'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`
            }
          >
            <div className="flex items-center gap-2 truncate">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[11px] font-semibold text-slate-300 border border-slate-700">
                {user?.email ? user.email.charAt(0).toUpperCase() : 'S'}
              </div>
              <p className="truncate text-xs text-slate-300">
                {user?.email || 'Settings'}
              </p>
            </div>
            <Settings className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </NavLink>
        </div>
      )}
    </aside>
  )
}
