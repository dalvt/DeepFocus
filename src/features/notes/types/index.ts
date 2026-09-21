export interface NoteWithDetails {
  id: string
  user_id: string
  subject_id: string | null
  task_id: string | null
  content: string
  created_at: string
  updated_at: string
  subject?: {
    id: string
    name: string
    color: string
  } | null
  task?: {
    id: string
    title: string
  } | null
}

export interface NoteFormData {
  subject_id: string | null
  task_id: string | null
  content: string
}
