-- ==============================================================================
-- Migration: Add optional direct task_id column to study_sessions
-- ==============================================================================

ALTER TABLE public.study_sessions
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL;

-- Index for querying sessions by task
CREATE INDEX IF NOT EXISTS idx_study_sessions_task_id ON public.study_sessions(task_id);
