-- ============================================
-- ClassMate AI — Study Plans
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. STUDY PLANS
-- ============================================
-- AI-generated study plans for upcoming exams/tests.

create table public.study_plans (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Exam details
  exam_name        text not null,
  exam_date        date not null,
  
  -- Scope
  course_ids       jsonb not null default '[]',   -- ["uuid1", "uuid2"]
  course_names     jsonb not null default '[]',   -- ["Course 1", "Course 2"]

  -- Study preferences
  daily_hours      numeric(3,1) not null default 2.0,   -- hours per day
  study_days       jsonb not null default '["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]',
  preferred_time   text not null default 'any',         -- morning, afternoon, evening, any

  -- Plan content
  plan_items       jsonb not null default '[]',    -- Array of plan item objects
  notes            text,                           -- Student's own notes about the plan
  ai_notes         text,                           -- AI's additional recommendations

  -- Metadata
  status           text not null default 'draft',  -- draft, active, completed, archived
  is_generated     boolean not null default false,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.study_plans is 'AI-generated study plans for upcoming exams';

-- ============================================
-- 2. STUDY PLAN ITEMS
-- ============================================
-- Individual study sessions within a plan.
-- These can be edited by the student.

create table public.study_plan_items (
  id               uuid primary key default gen_random_uuid(),
  plan_id          uuid not null references public.study_plans(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Schedule
  scheduled_date   date not null,
  start_time       text,            -- "09:00" format
  duration_minutes integer not null default 60,

  -- Content
  title            text not null,
  description      text not null default '',
  topic            text not null default '',
  category         text not null default 'review',  -- review, flashcards, practice, notes, new_material, break
  
  -- Source references
  lecture_ids      jsonb not null default '[]',
  lecture_names    jsonb not null default '[]',
  course_id        uuid,

  -- Status
  status           text not null default 'pending',  -- pending, in_progress, completed, skipped
  completed_at     timestamptz,
  priority         text not null default 'normal',   -- high, normal, low
  is_ai_generated  boolean not null default true,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.study_plan_items is 'Individual study sessions within a study plan';
comment on column public.study_plan_items.category is 'review | flashcards | practice | notes | new_material | break';
comment on column public.study_plan_items.status is 'pending | in_progress | completed | skipped';

-- Indexes
create index idx_study_plans_user_id on public.study_plans(user_id);
create index idx_study_plans_exam_date on public.study_plans(exam_date);
create index idx_study_plans_status on public.study_plans(status);
create index idx_study_plan_items_plan_id on public.study_plan_items(plan_id);
create index idx_study_plan_items_user_id on public.study_plan_items(user_id);
create index idx_study_plan_items_scheduled_date on public.study_plan_items(scheduled_date);
create index idx_study_plan_items_status on public.study_plan_items(status);

-- Updated_at triggers
create trigger set_updated_at
  before update on public.study_plans
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.study_plan_items
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.study_plans enable row level security;
alter table public.study_plan_items enable row level security;

create policy "Users can view own study plans"
  on public.study_plans for select
  using (auth.uid() = user_id);

create policy "Users can create own study plans"
  on public.study_plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own study plans"
  on public.study_plans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own study plans"
  on public.study_plans for delete
  using (auth.uid() = user_id);

create policy "Users can view own plan items"
  on public.study_plan_items for select
  using (auth.uid() = user_id);

create policy "Users can create own plan items"
  on public.study_plan_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update own plan items"
  on public.study_plan_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own plan items"
  on public.study_plan_items for delete
  using (auth.uid() = user_id);
