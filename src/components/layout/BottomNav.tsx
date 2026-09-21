import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, CheckSquare, Timer, CalendarDays, BookOpen } from 'lucide-react'

const mobileNavItems = [
  { name: 'Home', to: '/', icon: LayoutDashboard },
  { name: 'Tasks', to: '/tasks', icon: CheckSquare },
  { name: 'Timer', to: '/timer', icon: Timer, isPrimary: true },
  { name: 'Calendar', to: '/calendar', icon: CalendarDays },
  { name: 'Subjects', to: '/subjects', icon: BookOpen },
]

export const BottomNav: React.FC = () => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-800 bg-slate-950/95 pb-safe backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
        {mobileNavItems.map((item) => {
          const Icon = item.icon
          const isPrimary = item.isPrimary

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center transition-all duration-150 ${
                  isPrimary ? '-mt-4 mb-1' : 'flex-1 py-1'
                } ${
                  isActive ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isPrimary ? (
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition-transform active:scale-95 ${
                        isActive
                          ? 'bg-indigo-500 text-white shadow-indigo-500/30 ring-2 ring-indigo-400/50'
                          : 'bg-indigo-600 text-white shadow-indigo-600/30'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <Icon
                        className={`h-5 w-5 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`}
                      />
                      <span className="mt-1 text-[10px] tracking-tight">{item.name}</span>
                    </div>
                  )}
                  {isPrimary && (
                    <span className="mt-0.5 text-[10px] font-medium text-indigo-400">
                      {item.name}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
