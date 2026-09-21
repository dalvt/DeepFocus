import React, { useState, useRef } from 'react'
import {
  Download,
  Upload,
  Database as DatabaseIcon,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileJson,
  FileCheck,
} from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { useAuth } from '@/features/auth'
import { supabase } from '@/lib/supabase'
import { useQueryClient } from '@tanstack/react-query'
import type {
  Database,
  TaskPriority,
  TaskStatus,
  TaskType,
  StudyBlockType,
} from '@/types/database.types'

type SubjectInsert = Database['public']['Tables']['subjects']['Insert']
type TaskInsert = Database['public']['Tables']['tasks']['Insert']
type StudyBlockInsert = Database['public']['Tables']['study_blocks']['Insert']
type StudySessionInsert = Database['public']['Tables']['study_sessions']['Insert']
type GoalInsert = Database['public']['Tables']['goals']['Insert']
type RecurringEventInsert = Database['public']['Tables']['recurring_events']['Insert']
type ReviewItemInsert = Database['public']['Tables']['review_items']['Insert']

interface BackupPayload {
  app: string
  version: number
  exported_at: string
  user_email?: string | null
  counts: {
    subjects: number
    tasks: number
    study_sessions: number
    study_blocks: number
    goals: number
    recurring_events: number
    review_items?: number
  }
  data: {
    subjects: Record<string, unknown>[]
    tasks: Record<string, unknown>[]
    study_sessions: Record<string, unknown>[]
    study_blocks: Record<string, unknown>[]
    goals: Record<string, unknown>[]
    recurring_events: Record<string, unknown>[]
    review_items?: Record<string, unknown>[]
  }
}

export const BackupExportSection: React.FC = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Export State
  const [isExporting, setIsExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState(false)

  // Import State
  const [isImporting, setIsImporting] = useState(false)
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null)
  const [importStatusMessage, setImportStatusMessage] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')

  // 1. Export Data to JSON
  const handleExportData = async () => {
    if (!user) return
    setIsExporting(true)
    setExportSuccess(false)
    setImportError(null)

    try {
      // Fetch all user scoped entities
      const [
        { data: subjects = [], error: subErr },
        { data: tasks = [], error: taskErr },
        { data: studySessions = [], error: sessErr },
        { data: studyBlocks = [], error: blockErr },
        { data: goals = [], error: goalErr },
        { data: recurringEvents = [], error: recErr },
        { data: reviewItems = [], error: revErr },
      ] = await Promise.all([
        supabase.from('subjects').select('*').order('created_at', { ascending: true }),
        supabase.from('tasks').select('*').order('created_at', { ascending: true }),
        supabase.from('study_sessions').select('*').order('started_at', { ascending: true }),
        supabase.from('study_blocks').select('*').order('start_time', { ascending: true }),
        supabase.from('goals').select('*').order('week_start_date', { ascending: true }),
        supabase.from('recurring_events').select('*').order('day_of_week', { ascending: true }),
        supabase.from('review_items').select('*').order('created_at', { ascending: true }),
      ])

      if (subErr || taskErr || sessErr || blockErr || goalErr || recErr || revErr) {
        const anyErr = subErr || taskErr || sessErr || blockErr || goalErr || recErr || revErr
        throw new Error(anyErr?.message || 'Failed to query one or more tables from database')
      }

      const backup: BackupPayload = {
        app: 'DeepFocus',
        version: 1,
        exported_at: new Date().toISOString(),
        user_email: user.email,
        counts: {
          subjects: (subjects || []).length,
          tasks: (tasks || []).length,
          study_sessions: (studySessions || []).length,
          study_blocks: (studyBlocks || []).length,
          goals: (goals || []).length,
          recurring_events: (recurringEvents || []).length,
          review_items: (reviewItems || []).length,
        },
        data: {
          subjects: (subjects || []) as unknown as Record<string, unknown>[],
          tasks: (tasks || []) as unknown as Record<string, unknown>[],
          study_sessions: (studySessions || []) as unknown as Record<string, unknown>[],
          study_blocks: (studyBlocks || []) as unknown as Record<string, unknown>[],
          goals: (goals || []) as unknown as Record<string, unknown>[],
          recurring_events: (recurringEvents || []) as unknown as Record<string, unknown>[],
          review_items: (reviewItems || []) as unknown as Record<string, unknown>[],
        },
      }

      // Convert to formatted JSON Blob
      const jsonStr = JSON.stringify(backup, null, 2)
      const blob = new Blob([jsonStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)

      const dateKey = new Date().toISOString().slice(0, 10)
      const fileName = `deepfocus-backup-${dateKey}.json`

      // Trigger browser download
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 4000)
    } catch (err) {
      console.error('[DeepFocus Backup] Export error:', err)
      setImportError(err instanceof Error ? err.message : 'Error generating backup file')
    } finally {
      setIsExporting(false)
    }
  }

  // 2. Handle File Picker Selection & Parsing
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportError(null)
    setImportStatusMessage(null)

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)

      // Basic structure validation
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON file. Please provide a valid DeepFocus backup.')
      }

      const rawData = parsed.data || parsed
      const subjects = Array.isArray(rawData.subjects) ? rawData.subjects : []
      const tasks = Array.isArray(rawData.tasks) ? rawData.tasks : []
      const studySessions = Array.isArray(rawData.study_sessions) ? rawData.study_sessions : []
      const studyBlocks = Array.isArray(rawData.study_blocks) ? rawData.study_blocks : []
      const goals = Array.isArray(rawData.goals) ? rawData.goals : []
      const recurringEvents = Array.isArray(rawData.recurring_events) ? rawData.recurring_events : []
      const reviewItems = Array.isArray(rawData.review_items) ? rawData.review_items : []

      if (
        subjects.length === 0 &&
        tasks.length === 0 &&
        studySessions.length === 0 &&
        studyBlocks.length === 0 &&
        reviewItems.length === 0
      ) {
        throw new Error('No compatible study records found in this backup file.')
      }

      setPendingBackup({
        app: parsed.app || 'DeepFocus',
        version: parsed.version || 1,
        exported_at: parsed.exported_at || (file.lastModified ? new Date(file.lastModified).toISOString() : new Date().toISOString()),
        user_email: parsed.user_email,
        counts: {
          subjects: subjects.length,
          tasks: tasks.length,
          study_sessions: studySessions.length,
          study_blocks: studyBlocks.length,
          goals: goals.length,
          recurring_events: recurringEvents.length,
          review_items: reviewItems.length,
        },
        data: {
          subjects,
          tasks,
          study_sessions: studySessions,
          study_blocks: studyBlocks,
          goals,
          recurring_events: recurringEvents,
          review_items: reviewItems,
        },
      })
    } catch (err) {
      console.error('[DeepFocus Backup] Parsing error:', err)
      setImportError(err instanceof Error ? err.message : 'Failed to parse backup JSON file')
      setPendingBackup(null)
    } finally {
      // Reset input value so re-selecting the same file fires onChange
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // 3. Confirm and Execute Import
  const handleExecuteImport = async () => {
    if (!user || !pendingBackup) return
    setIsImporting(true)
    setImportError(null)
    setImportStatusMessage('Restoring study data...')

    try {
      const currentUserId = user.id
      const {
        subjects,
        tasks,
        study_blocks,
        study_sessions,
        goals,
        recurring_events,
        review_items,
      } = pendingBackup.data

      // Option A: If replace mode, clear existing user data in topological delete order
      if (importMode === 'replace') {
        setImportStatusMessage('Cleaning previous records...')
        await supabase.from('review_items').delete().eq('user_id', currentUserId)
        await supabase.from('study_sessions').delete().eq('user_id', currentUserId)
        await supabase.from('study_blocks').delete().eq('user_id', currentUserId)
        await supabase.from('goals').delete().eq('user_id', currentUserId)
        await supabase.from('recurring_events').delete().eq('user_id', currentUserId)
        await supabase.from('tasks').delete().eq('user_id', currentUserId)
        await supabase.from('subjects').delete().eq('user_id', currentUserId)
      }

      // Step 1: Subjects
      setImportStatusMessage('Importing subjects...')
      const validSubjectIds = new Set<string>()
      const sanitizedSubjects: SubjectInsert[] = subjects
        .filter((s) => typeof s.name === 'string' && s.name.trim().length > 0)
        .map((s) => ({
          id: typeof s.id === 'string' ? s.id : undefined,
          name: String(s.name),
          color: typeof s.color === 'string' ? s.color : '#6366f1',
          professor: typeof s.professor === 'string' ? s.professor : null,
          credits: typeof s.credits === 'number' ? s.credits : 3,
          user_id: currentUserId,
        }))

      sanitizedSubjects.forEach((s) => {
        if (s.id) validSubjectIds.add(s.id)
      })

      if (sanitizedSubjects.length > 0) {
        const { error: subErr } = await supabase.from('subjects').upsert(sanitizedSubjects)
        if (subErr) throw new Error(`Subjects import failed: ${subErr.message}`)
      }

      // Fetch all existing user subject IDs in DB to ensure FK safety
      const { data: dbSubjects } = await supabase.from('subjects').select('id')
      dbSubjects?.forEach((s) => validSubjectIds.add(s.id))

      // Step 2: Tasks
      setImportStatusMessage('Importing tasks & assignments...')
      const validTaskIds = new Set<string>()
      const sanitizedTasks: TaskInsert[] = tasks
        .filter((t) => typeof t.title === 'string' && t.title.trim().length > 0)
        .map((t) => {
          const subjectId = typeof t.subject_id === 'string' ? t.subject_id : null
          return {
            id: typeof t.id === 'string' ? t.id : undefined,
            title: String(t.title),
            description: typeof t.description === 'string' ? t.description : null,
            due_date: typeof t.due_date === 'string' ? t.due_date : null,
            priority: (t.priority as TaskPriority) || 'med',
            status: (t.status as TaskStatus) || 'pending',
            type: (t.type as TaskType) || 'task',
            subject_id: subjectId && validSubjectIds.has(subjectId) ? subjectId : null,
            user_id: currentUserId,
          }
        })

      sanitizedTasks.forEach((t) => {
        if (t.id) validTaskIds.add(t.id)
      })

      if (sanitizedTasks.length > 0) {
        const { error: taskErr } = await supabase.from('tasks').upsert(sanitizedTasks)
        if (taskErr) throw new Error(`Tasks import failed: ${taskErr.message}`)
      }

      const { data: dbTasks } = await supabase.from('tasks').select('id')
      dbTasks?.forEach((t) => validTaskIds.add(t.id))

      // Step 3: Study Blocks
      setImportStatusMessage('Importing study blocks...')
      const validBlockIds = new Set<string>()
      const sanitizedBlocks: StudyBlockInsert[] = study_blocks
        .filter((b) => {
          const subId = typeof b.subject_id === 'string' ? b.subject_id : null
          return (
            subId &&
            validSubjectIds.has(subId) &&
            typeof b.start_time === 'string' &&
            typeof b.end_time === 'string'
          )
        })
        .map((b) => {
          const taskId = typeof b.task_id === 'string' ? b.task_id : null
          return {
            id: typeof b.id === 'string' ? b.id : undefined,
            subject_id: String(b.subject_id),
            task_id: taskId && validTaskIds.has(taskId) ? taskId : null,
            start_time: String(b.start_time),
            end_time: String(b.end_time),
            planned: typeof b.planned === 'boolean' ? b.planned : true,
            type: (b.type as StudyBlockType) || 'pomodoro',
            user_id: currentUserId,
          }
        })

      sanitizedBlocks.forEach((b) => {
        if (b.id) validBlockIds.add(b.id)
      })

      if (sanitizedBlocks.length > 0) {
        const { error: blockErr } = await supabase.from('study_blocks').upsert(sanitizedBlocks)
        if (blockErr) throw new Error(`Study blocks import failed: ${blockErr.message}`)
      }

      const { data: dbBlocks } = await supabase.from('study_blocks').select('id')
      dbBlocks?.forEach((b) => validBlockIds.add(b.id))

      // Step 4: Study Sessions
      setImportStatusMessage('Importing study sessions & focus history...')
      const sanitizedSessions: StudySessionInsert[] = study_sessions
        .filter((s) => {
          const subId = typeof s.subject_id === 'string' ? s.subject_id : null
          return subId && validSubjectIds.has(subId) && typeof s.duration_minutes === 'number'
        })
        .map((s) => {
          const blockId = typeof s.study_block_id === 'string' ? s.study_block_id : null
          const taskId = typeof s.task_id === 'string' ? s.task_id : null
          return {
            id: typeof s.id === 'string' ? s.id : undefined,
            subject_id: String(s.subject_id),
            study_block_id: blockId && validBlockIds.has(blockId) ? blockId : null,
            task_id: taskId && validTaskIds.has(taskId) ? taskId : null,
            duration_minutes: Number(s.duration_minutes),
            started_at: typeof s.started_at === 'string' ? s.started_at : undefined,
            user_id: currentUserId,
          }
        })

      if (sanitizedSessions.length > 0) {
        const { error: sessErr } = await supabase.from('study_sessions').upsert(sanitizedSessions)
        if (sessErr) throw new Error(`Study sessions import failed: ${sessErr.message}`)
      }

      // Step 5: Goals
      setImportStatusMessage('Importing study goals...')
      const sanitizedGoals: GoalInsert[] = goals
        .filter((g) => typeof g.target_minutes_per_week === 'number' && typeof g.week_start_date === 'string')
        .map((g) => {
          const subId = typeof g.subject_id === 'string' ? g.subject_id : null
          return {
            id: typeof g.id === 'string' ? g.id : undefined,
            subject_id: subId && validSubjectIds.has(subId) ? subId : null,
            target_minutes_per_week: Number(g.target_minutes_per_week),
            week_start_date: String(g.week_start_date),
            user_id: currentUserId,
          }
        })

      if (sanitizedGoals.length > 0) {
        const { error: goalErr } = await supabase.from('goals').upsert(sanitizedGoals)
        if (goalErr) console.warn('[Backup] Goals upsert warning:', goalErr)
      }

      // Step 6: Recurring Events
      setImportStatusMessage('Importing class timetable...')
      const sanitizedEvents: RecurringEventInsert[] = recurring_events
        .filter((e) => {
          const subId = typeof e.subject_id === 'string' ? e.subject_id : null
          return (
            subId &&
            validSubjectIds.has(subId) &&
            typeof e.title === 'string' &&
            typeof e.day_of_week === 'number' &&
            typeof e.start_time === 'string' &&
            typeof e.end_time === 'string'
          )
        })
        .map((e) => ({
          id: typeof e.id === 'string' ? e.id : undefined,
          subject_id: String(e.subject_id),
          title: String(e.title),
          day_of_week: Number(e.day_of_week),
          start_time: String(e.start_time),
          end_time: String(e.end_time),
          user_id: currentUserId,
        }))

      if (sanitizedEvents.length > 0) {
        const { error: recErr } = await supabase.from('recurring_events').upsert(sanitizedEvents)
        if (recErr) console.warn('[Backup] Recurring events upsert warning:', recErr)
      }

      // Step 7: Spaced Repetition Review Items
      if (review_items && review_items.length > 0) {
        setImportStatusMessage('Importing spaced repetition review items...')
        const sanitizedReviews: ReviewItemInsert[] = review_items
          .filter((r) => typeof r.title === 'string' && r.title.trim().length > 0)
          .map((r) => {
            const subId = typeof r.subject_id === 'string' ? r.subject_id : null
            const taskId = typeof r.task_id === 'string' ? r.task_id : null
            return {
              id: typeof r.id === 'string' ? r.id : undefined,
              title: String(r.title),
              content: typeof r.content === 'string' ? r.content : '',
              type: r.type === 'topic' ? 'topic' : 'flashcard',
              subject_id: subId && validSubjectIds.has(subId) ? subId : null,
              task_id: taskId && validTaskIds.has(taskId) ? taskId : null,
              ease_factor: typeof r.ease_factor === 'number' ? r.ease_factor : 2.5,
              interval_days: typeof r.interval_days === 'number' ? r.interval_days : 0,
              repetitions: typeof r.repetitions === 'number' ? r.repetitions : 0,
              next_review_date:
                typeof r.next_review_date === 'string'
                  ? r.next_review_date
                  : new Date().toISOString(),
              user_id: currentUserId,
            }
          })

        if (sanitizedReviews.length > 0) {
          const { error: revErr } = await supabase.from('review_items').upsert(sanitizedReviews)
          if (revErr) console.warn('[Backup] Review items upsert warning:', revErr)
        }
      }

      // Invalidate all React Query caches across the whole app
      await queryClient.invalidateQueries()

      setImportStatusMessage('Restore complete!')
      setPendingBackup(null)
      setTimeout(() => {
        setImportStatusMessage(null)
      }, 5000)
    } catch (err) {
      console.error('[DeepFocus Backup] Restore failed:', err)
      setImportError(err instanceof Error ? err.message : 'Database restore encountered an error')
      setImportStatusMessage(null)
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <Card className="space-y-5">
      <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <DatabaseIcon className="h-4 w-4 text-indigo-400" />
          Backup & Data Management
        </h3>
        <Badge variant="indigo" size="sm">
          Portable JSON
        </Badge>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        Export your complete study workspace (courses, assignments, logged focus sessions, and goals)
        as an offline JSON snapshot, or restore previous backups on any device.
      </p>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Export Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-indigo-400" />
              <span className="text-sm font-semibold text-white">Export Workspace</span>
            </div>
            <p className="text-xs text-slate-400">
              Download all subjects, tasks, focus sessions, and schedule blocks in a single JSON file.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleExportData}
            disabled={isExporting}
            icon={
              isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : exportSuccess ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <Download className="h-4 w-4" />
              )
            }
            className="w-full"
          >
            {isExporting ? 'Generating JSON...' : exportSuccess ? 'Backup Downloaded!' : 'Download Backup'}
          </Button>
        </div>

        {/* Import Trigger Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/40 p-4 space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-semibold text-white">Restore Backup</span>
            </div>
            <p className="text-xs text-slate-400">
              Upload a previously exported DeepFocus JSON file to restore your academic data.
            </p>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              icon={<FileJson className="h-4 w-4 text-emerald-400" />}
              className="w-full"
            >
              Select Backup File (.json)
            </Button>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {importError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <div>
            <p className="font-semibold">Backup Operation Notice</p>
            <p className="mt-0.5 text-rose-200/90">{importError}</p>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {importStatusMessage && !pendingBackup && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          <FileCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{importStatusMessage}</span>
        </div>
      )}

      {/* Pending Import Confirmation Modal / Review Box */}
      {pendingBackup && (
        <div className="rounded-2xl border border-indigo-500/30 bg-slate-950/90 p-4 space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <FileJson className="h-4 w-4 text-indigo-400" />
              <span className="text-sm font-semibold text-white">Review Backup Contents</span>
            </div>
            <Badge variant="indigo" size="sm">
              Version {pendingBackup.version}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
              <span className="text-lg font-bold text-white block">
                {pendingBackup.counts.subjects}
              </span>
              <span className="text-[10px] uppercase text-slate-400">Subjects</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
              <span className="text-lg font-bold text-amber-400 block">
                {pendingBackup.counts.tasks}
              </span>
              <span className="text-[10px] uppercase text-slate-400">Tasks</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
              <span className="text-lg font-bold text-rose-400 block">
                {pendingBackup.counts.study_sessions}
              </span>
              <span className="text-[10px] uppercase text-slate-400">Sessions</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
              <span className="text-lg font-bold text-cyan-400 block">
                {pendingBackup.counts.study_blocks}
              </span>
              <span className="text-[10px] uppercase text-slate-400">Blocks</span>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2">
              <span className="text-lg font-bold text-purple-400 block">
                {pendingBackup.counts.review_items || 0}
              </span>
              <span className="text-[10px] uppercase text-slate-400">Reviews</span>
            </div>
          </div>

          {/* Import Strategy Selection */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-semibold text-slate-300 block">Restore Strategy:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                  importMode === 'merge'
                    ? 'border-indigo-500/60 bg-indigo-600/15'
                    : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="import_mode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="text-xs font-medium text-white block">Merge & Update</span>
                  <span className="text-[11px] text-slate-400">
                    Preserve existing records and upsert imported items
                  </span>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                  importMode === 'replace'
                    ? 'border-amber-500/60 bg-amber-600/15'
                    : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="import_mode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="mt-0.5 text-amber-500 focus:ring-amber-500"
                />
                <div>
                  <span className="text-xs font-medium text-amber-300 block">Clean Replace</span>
                  <span className="text-[11px] text-slate-400">
                    Wipe current tables and replace with backup data
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Import Action Controls */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPendingBackup(null)}
              disabled={isImporting}
            >
              Cancel
            </Button>
            <Button
              variant={importMode === 'replace' ? 'danger' : 'primary'}
              size="sm"
              onClick={handleExecuteImport}
              disabled={isImporting}
              icon={
                isImporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )
              }
            >
              {isImporting
                ? importStatusMessage || 'Importing Data...'
                : importMode === 'replace'
                  ? 'Confirm Clean Replace'
                  : 'Start Merge Import'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
