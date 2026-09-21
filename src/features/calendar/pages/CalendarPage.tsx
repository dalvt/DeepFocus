import React, { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  BookOpen,
  AlertTriangle,
  FileText,
  Filter,
  CalendarClock,
  Brain,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { MonthView } from '../components/MonthView'
import { WeekView } from '../components/WeekView'
import { DayView } from '../components/DayView'
import { QuickCreateEventModal } from '../components/QuickCreateEventModal'
import { RecurringEventsModal } from '../components/RecurringEventsModal'
import { TaskModal } from '@/features/tasks'
import {
  useStudyBlocksQuery,
  useRecurringEventsQuery,
  useUpdateStudyBlockMutation,
} from '../api/useCalendarData'
import { useTasksQuery, useUpdateTaskMutation, useDeleteTaskMutation } from '@/features/tasks'
import { useSubjectsQuery } from '@/features/subjects'
import { useReviewItemsQuery } from '@/features/reviews'
import { getMonthDays, getWeekDates, unifyCalendarItems } from '../utils/calendarHelpers'
import type { CalendarViewMode, CalendarFilterState, UnifiedCalendarItem } from '../types'
import type { TaskWithSubject, TaskFormData } from '@/features/tasks'

export const CalendarPage: React.FC = () => {
  const navigate = useNavigate()

  // Mobile check: default to 'day' view on small screens (< 768px)
  const [viewMode, setViewMode] = useState<CalendarViewMode>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'day'
    }
    return 'week'
  })

  // Resize listener to adapt default if needed
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640 && viewMode === 'month') {
        setViewMode('day')
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [viewMode])

  const [currentDate, setCurrentDate] = useState<Date>(new Date())

  // Filters State
  const [filters, setFilters] = useState<CalendarFilterState>({
    showTasks: true,
    showExamsDeadlines: true,
    showStudyBlocks: true,
    showRecurringClasses: true,
    showReviews: true,
    selectedSubjectId: 'all',
  })

  // Creation modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedSlotDate, setSelectedSlotDate] = useState<Date | null>(null)
  const [selectedSlotHour, setSelectedSlotHour] = useState<number | undefined>(undefined)

  // Recurring Events modal state
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false)

  // Edit Task modal state
  const [selectedTaskToEdit, setSelectedTaskToEdit] = useState<TaskWithSubject | null>(null)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)

  // Data Queries
  const { data: tasks = [] } = useTasksQuery()
  const { data: studyBlocks = [] } = useStudyBlocksQuery()
  const { data: recurringEvents = [] } = useRecurringEventsQuery()
  const { data: subjects = [] } = useSubjectsQuery()
  const { data: reviewItems = [] } = useReviewItemsQuery()

  // Mutations
  const updateStudyBlockMutation = useUpdateStudyBlockMutation()
  const updateTaskMutation = useUpdateTaskMutation()
  const deleteTaskMutation = useDeleteTaskMutation()

  // Visible Dates calculation
  const monthDays = useMemo(() => getMonthDays(currentDate), [currentDate])
  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate])

  const visibleDates = useMemo(() => {
    if (viewMode === 'month') return monthDays
    if (viewMode === 'week') return weekDates
    return [currentDate]
  }, [viewMode, monthDays, weekDates, currentDate])

  // Unified items
  const unifiedItems = useMemo(() => {
    return unifyCalendarItems(tasks, studyBlocks, recurringEvents, visibleDates, filters, reviewItems)
  }, [tasks, studyBlocks, recurringEvents, visibleDates, filters, reviewItems])

  // Navigation handlers
  const handlePrev = () => {
    const newD = new Date(currentDate)
    if (viewMode === 'month') newD.setMonth(newD.getMonth() - 1)
    else if (viewMode === 'week') newD.setDate(newD.getDate() - 7)
    else newD.setDate(newD.getDate() - 1)
    setCurrentDate(newD)
  }

  const handleNext = () => {
    const newD = new Date(currentDate)
    if (viewMode === 'month') newD.setMonth(newD.getMonth() + 1)
    else if (viewMode === 'week') newD.setDate(newD.getDate() + 7)
    else newD.setDate(newD.getDate() + 1)
    setCurrentDate(newD)
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  // Open Creation Modal
  const handleOpenAdd = (date: Date, hour?: number) => {
    setSelectedSlotDate(date)
    setSelectedSlotHour(hour)
    setIsCreateModalOpen(true)
  }

  // Drag & drop rescheduling for study blocks
  const handleRescheduleStudyBlock = async (blockId: string, newStart: Date, newEnd: Date) => {
    await updateStudyBlockMutation.mutateAsync({
      id: blockId,
      data: {
        start_time: newStart.toISOString(),
        end_time: newEnd.toISOString(),
      },
    })
  }

  // Handle clicking on an item
  const handleItemClick = (item: UnifiedCalendarItem) => {
    if (item.itemType === 'review') {
      navigate('/reviews')
      return
    }
    if (item.itemType === 'task' || item.itemType === 'exam_deadline') {
      if (item.rawTask) {
        setSelectedTaskToEdit(item.rawTask)
        setIsTaskModalOpen(true)
      }
    } else if (item.itemType === 'study_block' && item.rawStudyBlock) {
      // Allow editing or opening study block
      setSelectedSlotDate(item.startTime)
      setSelectedSlotHour(item.startTime.getHours())
      setIsCreateModalOpen(true)
    }
  }

  // Task modal submission
  const handleTaskModalSubmit = async (formData: TaskFormData) => {
    if (selectedTaskToEdit) {
      await updateTaskMutation.mutateAsync({
        id: selectedTaskToEdit.id,
        data: formData,
      })
    }
  }

  const handleTaskModalDelete = async (id: string) => {
    await deleteTaskMutation.mutateAsync(id)
  }

  // View title calculation
  const viewTitle = useMemo(() => {
    const monthName = currentDate.toLocaleDateString(undefined, { month: 'long' })
    const year = currentDate.getFullYear()

    if (viewMode === 'month') {
      return `${monthName} ${year}`
    } else if (viewMode === 'week') {
      const first = weekDates[0]
      const last = weekDates[6]
      return `${first.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${last.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
    } else {
      return currentDate.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
  }, [viewMode, currentDate, weekDates])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study Calendar & Schedule"
        description="Unified academic calendar combining scheduled study blocks, class lectures, assignments, and exam dates."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              icon={<CalendarClock className="h-4 w-4" />}
              onClick={() => setIsRecurringModalOpen(true)}
            >
              Recurring Classes
            </Button>
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => handleOpenAdd(currentDate)}
            >
              Schedule Block
            </Button>
          </div>
        }
      />

      {/* Control Bar: Date navigation + View modes */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Previous / Today / Next & Date Title */}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                onClick={handlePrev}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                title="Previous"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={handleToday}
                className="px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
              >
                Today
              </button>
              <button
                onClick={handleNext}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
                title="Next"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              {viewTitle}
            </h2>
          </div>

          {/* View Mode Selector (Month / Week / Day) */}
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1 self-start sm:self-auto">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                  viewMode === mode
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Toggle Filters Strip */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500 font-medium mr-1 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" /> Filters:
            </span>

            {/* Toggle: Study Blocks */}
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  showStudyBlocks: !prev.showStudyBlocks,
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition cursor-pointer border ${
                filters.showStudyBlocks
                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                  : 'bg-slate-950 text-slate-500 border-slate-800 line-through'
              }`}
            >
              <Clock className="h-3 w-3" />
              Study Blocks
            </button>

            {/* Toggle: Recurring Classes */}
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  showRecurringClasses: !prev.showRecurringClasses,
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition cursor-pointer border ${
                filters.showRecurringClasses
                  ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                  : 'bg-slate-950 text-slate-500 border-slate-800 line-through'
              }`}
            >
              <BookOpen className="h-3 w-3" />
              Classes & Lectures
            </button>

            {/* Toggle: Tasks */}
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  showTasks: !prev.showTasks,
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition cursor-pointer border ${
                filters.showTasks
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-950 text-slate-500 border-slate-800 line-through'
              }`}
            >
              <FileText className="h-3 w-3" />
              Tasks
            </button>

            {/* Toggle: Exams & Deadlines */}
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  showExamsDeadlines: !prev.showExamsDeadlines,
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition cursor-pointer border ${
                filters.showExamsDeadlines
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  : 'bg-slate-950 text-slate-500 border-slate-800 line-through'
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              Exams / Deadlines
            </button>

            {/* Toggle: Spaced Repetition Reviews */}
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  showReviews: !prev.showReviews,
                }))
              }
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition cursor-pointer border ${
                filters.showReviews
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                  : 'bg-slate-950 text-slate-500 border-slate-800 line-through'
              }`}
            >
              <Brain className="h-3 w-3" />
              Reviews
            </button>
          </div>

          {/* Subject Filter */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Subject:</span>
            <select
              value={filters.selectedSubjectId}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  selectedSubjectId: e.target.value,
                }))
              }
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Main View Area */}
      <div>
        {viewMode === 'month' && (
          <MonthView
            currentDate={currentDate}
            monthDays={monthDays}
            items={unifiedItems}
            onSelectDay={(date) => {
              setCurrentDate(date)
              setViewMode('day')
            }}
            onAddEvent={(date) => handleOpenAdd(date)}
            onItemClick={handleItemClick}
          />
        )}

        {viewMode === 'week' && (
          <WeekView
            weekDates={weekDates}
            items={unifiedItems}
            onAddSlot={(date, hour) => handleOpenAdd(date, hour)}
            onItemClick={handleItemClick}
            onRescheduleStudyBlock={handleRescheduleStudyBlock}
          />
        )}

        {viewMode === 'day' && (
          <DayView
            currentDate={currentDate}
            items={unifiedItems}
            onAddSlot={(date, hour) => handleOpenAdd(date, hour)}
            onItemClick={handleItemClick}
            onRescheduleStudyBlock={handleRescheduleStudyBlock}
          />
        )}
      </div>

      {/* Quick Create Modal (Study Block or Task) */}
      <QuickCreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        initialDate={selectedSlotDate}
        initialHour={selectedSlotHour}
      />

      {/* Task Edit Detail Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false)
          setSelectedTaskToEdit(null)
        }}
        onSubmit={handleTaskModalSubmit}
        onDelete={handleTaskModalDelete}
        initialData={selectedTaskToEdit}
      />

      {/* Recurring Events Manager Modal */}
      <RecurringEventsModal
        isOpen={isRecurringModalOpen}
        onClose={() => setIsRecurringModalOpen(false)}
        subjects={subjects}
        recurringEvents={recurringEvents}
      />
    </div>
  )
}
