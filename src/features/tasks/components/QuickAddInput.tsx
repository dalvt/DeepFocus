import React, { useState, useRef, useEffect } from 'react'
import { Plus, Check, Loader2, CornerDownLeft } from 'lucide-react'
import { useCreateTaskMutation } from '../api/useTasks'

export const QuickAddInput: React.FC = () => {
  const [title, setTitle] = useState('')
  const [justAdded, setJustAdded] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const createTaskMutation = useCreateTaskMutation()

  // Keyboard shortcut: Pressing '/' focuses quick add unless inside an input/textarea
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const taskTitle = title.trim()
    if (!taskTitle) return

    try {
      setTitle('')
      await createTaskMutation.mutateAsync({
        title: taskTitle,
        priority: 'med',
        status: 'pending',
        type: 'task',
        subject_id: null,
      })

      setJustAdded(true)
      setTimeout(() => setJustAdded(false), 1500)
    } catch (err) {
      console.error('Quick add failed:', err)
      setTitle(taskTitle) // Restore title on error
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative flex items-center w-full max-w-xs sm:max-w-sm"
    >
      <div className="relative w-full flex items-center">
        <div className="pointer-events-none absolute left-2.5 text-slate-500">
          {createTaskMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
          ) : justAdded ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Plus className="h-3.5 w-3.5" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quick add task... [/]"
          disabled={createTaskMutation.isPending}
          className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-1.5 pl-8 pr-7 text-xs text-white placeholder-slate-500 transition-all focus:border-indigo-500 focus:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />

        {title.trim() && (
          <button
            type="submit"
            className="absolute right-2 text-slate-400 hover:text-indigo-400 transition cursor-pointer"
            title="Press Enter to add"
          >
            <CornerDownLeft className="h-3 w-3" />
          </button>
        )}
      </div>
    </form>
  )
}
