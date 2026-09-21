-- ==============================================================================
-- DEEPFOCUS COMPLETE SUPABASE DATABASE SCHEMA
-- Description: Production-ready PostgreSQL schema for DeepFocus.
-- Includes tables, enums, triggers, foreign keys, indexes, and full RLS policies.
-- Safe to run in Supabase SQL Editor on a clean project.
-- ==============================================================================

-- 1. Custom Enum Types
DO $$ BEGIN
  CREATE TYPE task_priority AS ENUM ('low', 'med', 'high');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'done');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE task_type AS ENUM ('task', 'exam', 'deadline');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE study_block_type AS ENUM ('pomodoro', 'manual');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE review_item_type AS ENUM ('topic', 'flashcard');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Utility Trigger Function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 3. Tables Definition
-- ==============================================================================

-- Subjects: Academic courses, curriculum modules, and credit weights
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#6366f1',
  professor TEXT,
  credits INTEGER NOT NULL DEFAULT 3 CHECK (credits >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tasks: Assignments, homework, exams, and project milestones (subject_id is nullable)
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  priority task_priority NOT NULL DEFAULT 'med',
  status task_status NOT NULL DEFAULT 'pending',
  type task_type NOT NULL DEFAULT 'task',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Study Blocks: Timeboxed blocks scheduled on calendar / agenda
CREATE TABLE IF NOT EXISTS public.study_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  planned BOOLEAN NOT NULL DEFAULT true,
  type study_block_type NOT NULL DEFAULT 'pomodoro',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_study_block_times CHECK (end_time > start_time)
);

-- Study Sessions: Logged historical focus sessions completed by the user
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  study_block_id UUID REFERENCES public.study_blocks(id) ON DELETE SET NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 0),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Goals: Weekly study targets in minutes per subject or general
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  target_minutes_per_week INTEGER NOT NULL CHECK (target_minutes_per_week > 0),
  week_start_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_subject_week_goal UNIQUE (user_id, subject_id, week_start_date)
);

-- Recurring Events: Weekly scheduled classes, lectures, or regular study blocks
CREATE TABLE IF NOT EXISTS public.recurring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT check_recurring_event_times CHECK (end_time > start_time)
);

-- Review Items: Spaced repetition flashcards and review topics
CREATE TABLE IF NOT EXISTS public.review_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  type review_item_type NOT NULL DEFAULT 'flashcard',
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
  interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
  next_review_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Review Logs: Spaced repetition historical review audit logs
CREATE TABLE IF NOT EXISTS public.review_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  review_item_id UUID NOT NULL REFERENCES public.review_items(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 4),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  scheduled_days INTEGER NOT NULL DEFAULT 1
);

-- ==============================================================================
-- 3.1 Compatibility / Upgrade Safeguards (for existing databases)
-- ==============================================================================

-- Ensure tasks.subject_id is nullable (needed for rapid uncategorized task creation)
ALTER TABLE public.tasks ALTER COLUMN subject_id DROP NOT NULL;

-- Ensure study_sessions has task_id (added in recent migration for direct task focus)
ALTER TABLE public.study_sessions
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL;

-- Ensure study_sessions has study_block_id
ALTER TABLE public.study_sessions
  ADD COLUMN IF NOT EXISTS study_block_id UUID REFERENCES public.study_blocks(id) ON DELETE SET NULL;

-- Ensure study_blocks has task_id
ALTER TABLE public.study_blocks
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL;

-- ==============================================================================
-- 4. Performance Indexes
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON public.subjects(user_id);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_subject_id ON public.tasks(subject_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_due_date ON public.tasks(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON public.tasks(user_id, status);

CREATE INDEX IF NOT EXISTS idx_study_blocks_user_id ON public.study_blocks(user_id);
CREATE INDEX IF NOT EXISTS idx_study_blocks_subject_id ON public.study_blocks(subject_id);
CREATE INDEX IF NOT EXISTS idx_study_blocks_task_id ON public.study_blocks(task_id);
CREATE INDEX IF NOT EXISTS idx_study_blocks_user_start_time ON public.study_blocks(user_id, start_time);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON public.study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_subject_id ON public.study_sessions(subject_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_study_block_id ON public.study_sessions(study_block_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_task_id ON public.study_sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_started_at ON public.study_sessions(user_id, started_at);

CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_subject_id ON public.goals(subject_id);
CREATE INDEX IF NOT EXISTS idx_goals_week_start ON public.goals(user_id, week_start_date);

CREATE INDEX IF NOT EXISTS idx_recurring_events_user_id ON public.recurring_events(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_events_subject_id ON public.recurring_events(subject_id);
CREATE INDEX IF NOT EXISTS idx_recurring_events_day ON public.recurring_events(user_id, day_of_week);

CREATE INDEX IF NOT EXISTS idx_review_items_user_id ON public.review_items(user_id);
CREATE INDEX IF NOT EXISTS idx_review_items_subject_id ON public.review_items(subject_id);
CREATE INDEX IF NOT EXISTS idx_review_items_task_id ON public.review_items(task_id);
CREATE INDEX IF NOT EXISTS idx_review_items_due ON public.review_items(user_id, next_review_date);

CREATE INDEX IF NOT EXISTS idx_review_logs_user_id ON public.review_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_review_logs_item ON public.review_logs(review_item_id);
CREATE INDEX IF NOT EXISTS idx_review_logs_user_reviewed ON public.review_logs(user_id, reviewed_at);

-- ==============================================================================
-- 5. Row-Level Security (RLS) Configuration
-- ==============================================================================

ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_logs ENABLE ROW LEVEL SECURITY;

-- Subjects Policies
DROP POLICY IF EXISTS "Users can view their own subjects" ON public.subjects;
CREATE POLICY "Users can view their own subjects"
  ON public.subjects FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own subjects" ON public.subjects;
CREATE POLICY "Users can insert their own subjects"
  ON public.subjects FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own subjects" ON public.subjects;
CREATE POLICY "Users can update their own subjects"
  ON public.subjects FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own subjects" ON public.subjects;
CREATE POLICY "Users can delete their own subjects"
  ON public.subjects FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Tasks Policies
DROP POLICY IF EXISTS "Users can view their own tasks" ON public.tasks;
CREATE POLICY "Users can view their own tasks"
  ON public.tasks FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own tasks" ON public.tasks;
CREATE POLICY "Users can insert their own tasks"
  ON public.tasks FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own tasks" ON public.tasks;
CREATE POLICY "Users can update their own tasks"
  ON public.tasks FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own tasks" ON public.tasks;
CREATE POLICY "Users can delete their own tasks"
  ON public.tasks FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Study Blocks Policies
DROP POLICY IF EXISTS "Users can view their own study blocks" ON public.study_blocks;
CREATE POLICY "Users can view their own study blocks"
  ON public.study_blocks FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own study blocks" ON public.study_blocks;
CREATE POLICY "Users can insert their own study blocks"
  ON public.study_blocks FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own study blocks" ON public.study_blocks;
CREATE POLICY "Users can update their own study blocks"
  ON public.study_blocks FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own study blocks" ON public.study_blocks;
CREATE POLICY "Users can delete their own study blocks"
  ON public.study_blocks FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Study Sessions Policies
DROP POLICY IF EXISTS "Users can view their own study sessions" ON public.study_sessions;
CREATE POLICY "Users can view their own study sessions"
  ON public.study_sessions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own study sessions" ON public.study_sessions;
CREATE POLICY "Users can insert their own study sessions"
  ON public.study_sessions FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own study sessions" ON public.study_sessions;
CREATE POLICY "Users can update their own study sessions"
  ON public.study_sessions FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own study sessions" ON public.study_sessions;
CREATE POLICY "Users can delete their own study sessions"
  ON public.study_sessions FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Goals Policies
DROP POLICY IF EXISTS "Users can view their own goals" ON public.goals;
CREATE POLICY "Users can view their own goals"
  ON public.goals FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own goals" ON public.goals;
CREATE POLICY "Users can insert their own goals"
  ON public.goals FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own goals" ON public.goals;
CREATE POLICY "Users can update their own goals"
  ON public.goals FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own goals" ON public.goals;
CREATE POLICY "Users can delete their own goals"
  ON public.goals FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Recurring Events Policies
DROP POLICY IF EXISTS "Users can view their own recurring events" ON public.recurring_events;
CREATE POLICY "Users can view their own recurring events"
  ON public.recurring_events FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own recurring events" ON public.recurring_events;
CREATE POLICY "Users can insert their own recurring events"
  ON public.recurring_events FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own recurring events" ON public.recurring_events;
CREATE POLICY "Users can update their own recurring events"
  ON public.recurring_events FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own recurring events" ON public.recurring_events;
CREATE POLICY "Users can delete their own recurring events"
  ON public.recurring_events FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Review Items Policies
DROP POLICY IF EXISTS "Users can view their own review items" ON public.review_items;
CREATE POLICY "Users can view their own review items"
  ON public.review_items FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own review items" ON public.review_items;
CREATE POLICY "Users can insert their own review items"
  ON public.review_items FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own review items" ON public.review_items;
CREATE POLICY "Users can update their own review items"
  ON public.review_items FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own review items" ON public.review_items;
CREATE POLICY "Users can delete their own review items"
  ON public.review_items FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Review Logs Policies
DROP POLICY IF EXISTS "Users can view their own review logs" ON public.review_logs;
CREATE POLICY "Users can view their own review logs"
  ON public.review_logs FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own review logs" ON public.review_logs;
CREATE POLICY "Users can insert their own review logs"
  ON public.review_logs FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own review logs" ON public.review_logs;
CREATE POLICY "Users can update their own review logs"
  ON public.review_logs FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own review logs" ON public.review_logs;
CREATE POLICY "Users can delete their own review logs"
  ON public.review_logs FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- 6. Schema Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
