import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { WeeklyGoalWithDetails, GoalFormData } from '../types'
import type { GoalInsert } from '@/types/database.types'
import { getWeekStart, toDateKey } from '@/features/metrics/api/useMetricsData'

export const GOALS_QUERY_KEY = ['goals'] as const

export const useGoalsQuery = (weekStartDate?: string) => {
  const targetWeekStart = weekStartDate || toDateKey(getWeekStart())

  return useQuery({
    queryKey: [...GOALS_QUERY_KEY, targetWeekStart],
    queryFn: async (): Promise<WeeklyGoalWithDetails[]> => {
      // 1. Fetch goals for this week
      const { data: goals, error: goalsError } = await supabase
        .from('goals')
        .select('*, subject:subjects(id, name, color)')
        .eq('week_start_date', targetWeekStart)

      if (goalsError) throw goalsError

      // 2. Fetch sessions for this week to calculate actual study time
      const weekStartObj = new Date(`${targetWeekStart}T00:00:00`)
      const weekEndObj = new Date(weekStartObj)
      weekEndObj.setDate(weekEndObj.getDate() + 7)

      const { data: sessions, error: sessionsError } = await supabase
        .from('study_sessions')
        .select('subject_id, duration_minutes')
        .gte('started_at', weekStartObj.toISOString())
        .lt('started_at', weekEndObj.toISOString())

      if (sessionsError) throw sessionsError

      // Map actual minutes per subject and overall
      const actualBySubject: Record<string, number> = {}
      let totalActual = 0

      ;(sessions || []).forEach((s) => {
        const mins = s.duration_minutes || 0
        totalActual += mins
        if (s.subject_id) {
          actualBySubject[s.subject_id] = (actualBySubject[s.subject_id] || 0) + mins
        }
      })

      return (goals || []).map((g) => {
        const actual = g.subject_id === null ? totalActual : actualBySubject[g.subject_id] || 0
        const target = g.target_minutes_per_week || 1
        const percentage = Math.round((actual / target) * 100)
        return {
          ...g,
          actual_minutes: actual,
          percentage,
          is_met: actual >= target,
        }
      })
    },
  })
}

export const useUpsertGoalMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: GoalFormData) => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('User not authenticated')

      // Check for existing
      let checkQuery = supabase
        .from('goals')
        .select('id')
        .eq('week_start_date', formData.week_start_date)

      if (formData.subject_id === null) {
        checkQuery = checkQuery.is('subject_id', null)
      } else {
        checkQuery = checkQuery.eq('subject_id', formData.subject_id)
      }

      const { data: existing, error: findError } = await checkQuery.maybeSingle()
      if (findError) throw findError

      if (existing) {
        const { data, error } = await supabase
          .from('goals')
          .update({ target_minutes_per_week: formData.target_minutes_per_week })
          .eq('id', existing.id)
          .select('*, subject:subjects(id, name, color)')
          .single()

        if (error) throw error
        return data
      } else {
        const payload: GoalInsert = {
          user_id: user.id,
          subject_id: formData.subject_id,
          target_minutes_per_week: formData.target_minutes_per_week,
          week_start_date: formData.week_start_date,
        }

        const { data, error } = await supabase
          .from('goals')
          .insert(payload)
          .select('*, subject:subjects(id, name, color)')
          .single()

        if (error) throw error
        return data
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GOALS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['metrics-overview'] })
    },
  })
}

export const useDeleteGoalMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('goals').delete().eq('id', id)
      if (error) throw error
      return id
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GOALS_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['metrics-overview'] })
    },
  })
}
