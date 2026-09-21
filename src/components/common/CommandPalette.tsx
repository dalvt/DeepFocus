import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  LayoutDashboard,
  CheckSquare,
  Timer,
  Calendar,
  BookOpen,
  Target,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Plus,
  ArrowRight,
  Sparkles,
  Loader2,
  Check,
  Brain,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { useSidebar } from '@/context/SidebarContext'
import { useCreateTaskMutation } from '@/features/tasks/api/useTasks'

interface ActionItem {
  id: string
  title: string
  subtitle?: string
  icon: React.ReactNode
  category: 'Navigation' | 'Actions' | 'Task'
  keywords?: string[]
  onSelect: () => void | Promise<void>
}

interface CommandPaletteModalProps {
  onClose: () => void
}

const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({ onClose }) => {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isCreatingTask, setIsCreatingTask] = useState(false)
  const [taskCreatedSuccess, setTaskCreatedSuccess] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { isCollapsed, toggleSidebar } = useSidebar()
  const createTaskMutation = useCreateTaskMutation()

  // Focus search input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[data-active="true"]')
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex])

  const handleCreateQuickTask = async (taskTitle: string) => {
    const trimmed = taskTitle.trim()
    if (!trimmed) return

    setIsCreatingTask(true)
    try {
      await createTaskMutation.mutateAsync({
        title: trimmed,
        priority: 'med',
        status: 'pending',
        type: 'task',
        subject_id: null,
      })
      setTaskCreatedSuccess(true)
      setTimeout(() => {
        onClose()
      }, 700)
    } catch (err) {
      console.error('[CommandPalette] Failed to create task:', err)
      setIsCreatingTask(false)
    }
  }

  // Define static navigation and action commands
  const baseActions: ActionItem[] = [
    // Quick Actions
    {
      id: 'action-theme',
      title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
      subtitle: `Current: ${theme === 'dark' ? 'Dark' : 'Light'} theme`,
      icon: theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-400" />,
      category: 'Actions',
      keywords: ['theme', 'mode', 'dark', 'light', 'color', 'toggle'],
      onSelect: () => {
        toggleTheme()
        onClose()
      },
    },
    {
      id: 'action-toggle-sidebar',
      title: isCollapsed ? 'Expand Navigation Sidebar' : 'Collapse Navigation Sidebar',
      subtitle: 'Toggle navigation sidebar rail (Ctrl+B)',
      icon: isCollapsed ? <PanelLeftOpen className="h-4 w-4 text-indigo-400" /> : <PanelLeftClose className="h-4 w-4 text-slate-400" />,
      category: 'Actions',
      keywords: ['sidebar', 'menu', 'collapse', 'expand', 'toggle', 'navigation', 'panel'],
      onSelect: () => {
        toggleSidebar()
        onClose()
      },
    },
    {
      id: 'action-timer',
      title: 'Start Focus Timer',
      subtitle: 'Open pomodoro focus mode',
      icon: <Timer className="h-4 w-4 text-rose-400" />,
      category: 'Actions',
      keywords: ['timer', 'pomodoro', 'focus', 'start', 'clock', 'study'],
      onSelect: () => {
        navigate('/timer')
        onClose()
      },
    },
    {
      id: 'action-set-goals',
      title: 'Set Weekly Study Goals',
      subtitle: 'Adjust target study hours per subject',
      icon: <Target className="h-4 w-4 text-emerald-400" />,
      category: 'Actions',
      keywords: ['goals', 'targets', 'hours', 'milestones', 'weekly'],
      onSelect: () => {
        navigate('/goals')
        onClose()
      },
    },
    {
      id: 'action-reviews',
      title: 'Review Due Cards',
      subtitle: 'Start spaced repetition study session',
      icon: <Brain className="h-4 w-4 text-indigo-400" />,
      category: 'Actions',
      keywords: ['review', 'flashcards', 'spaced', 'repetition', 'sm2', 'study', 'cards'],
      onSelect: () => {
        navigate('/reviews')
        onClose()
      },
    },

    // Navigation
    {
      id: 'nav-dashboard',
      title: 'Go to Dashboard',
      subtitle: "Today's agenda, deadlines & streak overview",
      icon: <LayoutDashboard className="h-4 w-4 text-indigo-400" />,
      category: 'Navigation',
      keywords: ['home', 'dashboard', 'agenda', 'overview', 'summary'],
      onSelect: () => {
        navigate('/')
        onClose()
      },
    },
    {
      id: 'nav-tasks',
      title: 'Go to Tasks & Assignments',
      subtitle: 'Manage kanban tasks, exams & deadlines',
      icon: <CheckSquare className="h-4 w-4 text-amber-400" />,
      category: 'Navigation',
      keywords: ['tasks', 'todo', 'assignments', 'homework', 'exams', 'deadlines'],
      onSelect: () => {
        navigate('/tasks')
        onClose()
      },
    },
    {
      id: 'nav-timer',
      title: 'Go to Focus Timer',
      subtitle: 'Customizable work/break pomodoro & stopwatch',
      icon: <Timer className="h-4 w-4 text-rose-400" />,
      category: 'Navigation',
      keywords: ['timer', 'pomodoro', 'stopwatch', 'focus'],
      onSelect: () => {
        navigate('/timer')
        onClose()
      },
    },
    {
      id: 'nav-calendar',
      title: 'Go to Study Calendar',
      subtitle: 'Month, week and day schedule with recurring classes',
      icon: <Calendar className="h-4 w-4 text-teal-400" />,
      category: 'Navigation',
      keywords: ['calendar', 'schedule', 'week', 'month', 'classes'],
      onSelect: () => {
        navigate('/calendar')
        onClose()
      },
    },
    {
      id: 'nav-subjects',
      title: 'Go to Subjects & Courses',
      subtitle: 'Manage courses, professors, credits and colors',
      icon: <BookOpen className="h-4 w-4 text-violet-400" />,
      category: 'Navigation',
      keywords: ['subjects', 'courses', 'classes', 'professors'],
      onSelect: () => {
        navigate('/subjects')
        onClose()
      },
    },
    {
      id: 'nav-reviews',
      title: 'Go to Reviews & Spaced Repetition',
      subtitle: 'Flashcards, recall topics & SM-2 schedules',
      icon: <Brain className="h-4 w-4 text-indigo-400" />,
      category: 'Navigation',
      keywords: ['reviews', 'flashcards', 'anki', 'memory', 'repetition', 'topics', 'cards'],
      onSelect: () => {
        navigate('/reviews')
        onClose()
      },
    },
    {
      id: 'nav-goals',
      title: 'Go to Goals & Milestones',
      subtitle: 'Weekly study target tracking & settings',
      icon: <Target className="h-4 w-4 text-emerald-400" />,
      category: 'Navigation',
      keywords: ['goals', 'targets', 'progress'],
      onSelect: () => {
        navigate('/goals')
        onClose()
      },
    },
    {
      id: 'nav-metrics',
      title: 'Go to Study Analytics',
      subtitle: 'Consistency heatmap, weekly distribution & charts',
      icon: <BarChart3 className="h-4 w-4 text-pink-400" />,
      category: 'Navigation',
      keywords: ['metrics', 'analytics', 'stats', 'heatmap', 'charts'],
      onSelect: () => {
        navigate('/metrics')
        onClose()
      },
    },
    {
      id: 'nav-settings',
      title: 'Go to Settings',
      subtitle: 'Account, sound preferences, intervals',
      icon: <Settings className="h-4 w-4 text-slate-400" />,
      category: 'Navigation',
      keywords: ['settings', 'preferences', 'profile', 'logout', 'account'],
      onSelect: () => {
        navigate('/settings')
        onClose()
      },
    },
  ]

  // Filter actions based on query
  const q = query.trim().toLowerCase()
  const dynamicActions: ActionItem[] = []

  // If user typed something, offer a top option to immediately create a task
  if (q.length > 0) {
    dynamicActions.push({
      id: 'dynamic-create-task',
      title: `Create task "${query.trim()}"`,
      subtitle: 'Press Enter to save to your inbox',
      icon: isCreatingTask ? (
        <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
      ) : taskCreatedSuccess ? (
        <Check className="h-4 w-4 text-emerald-400" />
      ) : (
        <Plus className="h-4 w-4 text-indigo-400" />
      ),
      category: 'Task',
      onSelect: () => handleCreateQuickTask(query),
    })
  }

  const filteredBase = baseActions.filter((action) => {
    if (!q) return true
    const matchTitle = action.title.toLowerCase().includes(q)
    const matchSubtitle = action.subtitle?.toLowerCase().includes(q)
    const matchKeywords = action.keywords?.some((k) => k.toLowerCase().includes(q))
    return matchTitle || matchSubtitle || matchKeywords
  })

  const allFiltered = [...dynamicActions, ...filteredBase]

  // Keyboard navigation within list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % (allFiltered.length || 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + allFiltered.length) % (allFiltered.length || 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = allFiltered[selectedIndex]
      if (item) {
        item.onSelect()
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 shadow-2xl shadow-black/60 ring-1 ring-white/10 backdrop-blur-xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search & Prompt Bar */}
        <div className="relative flex items-center border-b border-slate-800 px-4 py-3.5">
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Type a command, search pages, or type to create a task..."
            className="ml-3 w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              className="rounded px-1.5 py-0.5 text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Clear
            </button>
          )}
          <span className="ml-2 hidden sm:inline-flex items-center rounded-md border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
            ESC
          </span>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-800/50 scrollbar-thin scrollbar-thumb-slate-700"
        >
          {allFiltered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              <Sparkles className="mx-auto h-6 w-6 text-slate-600 mb-2" />
              No commands matching &quot;{query}&quot;
            </div>
          ) : (
            allFiltered.map((item, idx) => {
              const isSelected = idx === selectedIndex
              return (
                <div
                  key={item.id}
                  data-active={isSelected}
                  onClick={() => item.onSelect()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-600/20 text-white border border-indigo-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                          : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-none truncate">
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className="text-xs text-slate-400 truncate mt-1">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {item.category === 'Task' && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                        Quick Add
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold hidden sm:inline-block">
                      {item.category}
                    </span>
                    {isSelected && (
                      <ArrowRight className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/40 px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-300">
                ↑
              </kbd>{' '}
              <kbd className="rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-300">
                ↓
              </kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-300">
                ↵
              </kbd>{' '}
              Select
            </span>
          </div>
          <span className="text-slate-400 font-medium">DeepFocus Command Palette</span>
        </div>
      </div>
    </div>
  )
}

export const CommandPalette: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)

  // Listen for Cmd+K / Ctrl+K and custom trigger events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault()
        setIsOpen(false)
      }
    }

    const handleCustomOpen = () => {
      setIsOpen(true)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('open-command-palette', handleCustomOpen)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('open-command-palette', handleCustomOpen)
    }
  }, [isOpen])

  if (!isOpen) return null

  return <CommandPaletteModal onClose={() => setIsOpen(false)} />
}
