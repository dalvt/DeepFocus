export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type TaskPriority = 'low' | 'med' | 'high'
export type TaskStatus = 'pending' | 'in_progress' | 'done'
export type TaskType = 'task' | 'exam' | 'deadline'
export type StudyBlockType = 'pomodoro' | 'manual'
export type ReviewItemType = 'topic' | 'flashcard'

export interface Database {
  public: {
    Tables: {
      subjects: {
        Row: {
          id: string
          user_id: string
          name: string
          color: string
          professor: string | null
          credits: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          color?: string
          professor?: string | null
          credits?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          color?: string
          professor?: string | null
          credits?: number
          created_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          subject_id: string | null
          title: string
          description: string | null
          due_date: string | null
          priority: TaskPriority
          status: TaskStatus
          type: TaskType
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id?: string | null
          title: string
          description?: string | null
          due_date?: string | null
          priority?: TaskPriority
          status?: TaskStatus
          type?: TaskType
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string | null
          title?: string
          description?: string | null
          due_date?: string | null
          priority?: TaskPriority
          status?: TaskStatus
          type?: TaskType
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
      study_blocks: {
        Row: {
          id: string
          user_id: string
          subject_id: string
          task_id: string | null
          start_time: string
          end_time: string
          planned: boolean
          type: StudyBlockType
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id: string
          task_id?: string | null
          start_time: string
          end_time: string
          planned?: boolean
          type?: StudyBlockType
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string
          task_id?: string | null
          start_time?: string
          end_time?: string
          planned?: boolean
          type?: StudyBlockType
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'study_blocks_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'study_blocks_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
        ]
      }
      study_sessions: {
        Row: {
          id: string
          user_id: string
          study_block_id: string | null
          subject_id: string
          duration_minutes: number
          started_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          study_block_id?: string | null
          subject_id: string
          duration_minutes: number
          started_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          study_block_id?: string | null
          subject_id?: string
          duration_minutes?: number
          started_at?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'study_sessions_study_block_id_fkey'
            columns: ['study_block_id']
            isOneToOne: false
            referencedRelation: 'study_blocks'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'study_sessions_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
      goals: {
        Row: {
          id: string
          user_id: string
          subject_id: string | null
          target_minutes_per_week: number
          week_start_date: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id?: string | null
          target_minutes_per_week: number
          week_start_date: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string | null
          target_minutes_per_week?: number
          week_start_date?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'goals_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
      notes: {
        Row: {
          id: string
          user_id: string
          subject_id: string | null
          task_id: string | null
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id?: string | null
          task_id?: string | null
          content?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string | null
          task_id?: string | null
          content?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notes_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notes_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
        ]
      }
      recurring_events: {
        Row: {
          id: string
          user_id: string
          subject_id: string
          title: string
          day_of_week: number
          start_time: string
          end_time: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id: string
          title: string
          day_of_week: number
          start_time: string
          end_time: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string
          title?: string
          day_of_week?: number
          start_time?: string
          end_time?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recurring_events_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
      review_items: {
        Row: {
          id: string
          user_id: string
          subject_id: string | null
          task_id: string | null
          type: ReviewItemType
          title: string
          content: string
          ease_factor: number
          interval_days: number
          repetitions: number
          next_review_date: string
          last_reviewed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          subject_id?: string | null
          task_id?: string | null
          type?: ReviewItemType
          title: string
          content?: string
          ease_factor?: number
          interval_days?: number
          repetitions?: number
          next_review_date?: string
          last_reviewed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          subject_id?: string | null
          task_id?: string | null
          type?: ReviewItemType
          title?: string
          content?: string
          ease_factor?: number
          interval_days?: number
          repetitions?: number
          next_review_date?: string
          last_reviewed_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'review_items_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'review_items_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
        ]
      }
      review_logs: {
        Row: {
          id: string
          user_id: string
          review_item_id: string
          rating: number
          reviewed_at: string
          scheduled_days: number
        }
        Insert: {
          id?: string
          user_id?: string
          review_item_id: string
          rating: number
          reviewed_at?: string
          scheduled_days: number
        }
        Update: {
          id?: string
          user_id?: string
          review_item_id?: string
          rating?: number
          reviewed_at?: string
          scheduled_days?: number
        }
        Relationships: [
          {
            foreignKeyName: 'review_logs_review_item_id_fkey'
            columns: ['review_item_id']
            isOneToOne: false
            referencedRelation: 'review_items'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      task_priority: TaskPriority
      task_status: TaskStatus
      task_type: TaskType
      study_block_type: StudyBlockType
      review_item_type: ReviewItemType
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]

// Entity Convenience Aliases
export type Subject = Tables<'subjects'>
export type SubjectInsert = TablesInsert<'subjects'>
export type SubjectUpdate = TablesUpdate<'subjects'>

export type Task = Tables<'tasks'>
export type TaskInsert = TablesInsert<'tasks'>
export type TaskUpdate = TablesUpdate<'tasks'>

export type StudyBlock = Tables<'study_blocks'>
export type StudyBlockInsert = TablesInsert<'study_blocks'>
export type StudyBlockUpdate = TablesUpdate<'study_blocks'>

export type StudySession = Tables<'study_sessions'>
export type StudySessionInsert = TablesInsert<'study_sessions'>
export type StudySessionUpdate = TablesUpdate<'study_sessions'>

export type Goal = Tables<'goals'>
export type GoalInsert = TablesInsert<'goals'>
export type GoalUpdate = TablesUpdate<'goals'>

export type Note = Tables<'notes'>
export type NoteInsert = TablesInsert<'notes'>
export type NoteUpdate = TablesUpdate<'notes'>

export type RecurringEvent = Tables<'recurring_events'>
export type RecurringEventInsert = TablesInsert<'recurring_events'>
export type RecurringEventUpdate = TablesUpdate<'recurring_events'>

export type ReviewItem = Tables<'review_items'>
export type ReviewItemInsert = TablesInsert<'review_items'>
export type ReviewItemUpdate = TablesUpdate<'review_items'>

export type ReviewLog = Tables<'review_logs'>
export type ReviewLogInsert = TablesInsert<'review_logs'>
export type ReviewLogUpdate = TablesUpdate<'review_logs'>

