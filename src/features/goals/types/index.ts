export interface WeeklyGoalWithDetails {
  id: string
  user_id: string
  subject_id: string | null
  target_minutes_per_week: number
  week_start_date: string // YYYY-MM-DD
  created_at: string
  subject?: {
    id: string
    name: string
    color: string
  } | null
  actual_minutes: number
  percentage: number
  is_met: boolean
}

export interface GoalFormData {
  subject_id: string | null
  target_minutes_per_week: number
  week_start_date: string
}
