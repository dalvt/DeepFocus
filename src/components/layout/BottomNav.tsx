import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, CheckSquare, Timer, CalendarDays, BookOpen } from 'lucide-react'

const mobileNavItems = [
  { name: 'Home', to: '/', icon: LayoutDashboard },
  { name: 'Tasks', to: '/tasks', icon: CheckSquare },
  { name: 'Timer', to: '/timer', icon: Timer },
  { name: 'Calendar', to: '/calendar', icon: CalendarDays },
  { name: 'Subjects', to: '/subjects', icon: BookOpen },
]

export const BottomNav: React.FC = () => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-750 bg-slate-950/90 pb-safe backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
        {mobileNavItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
                  isActive ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[10px] tracking-tight">{item.name}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
