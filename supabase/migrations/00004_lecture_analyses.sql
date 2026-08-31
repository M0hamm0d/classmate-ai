-- ============================================
-- ClassMate AI — Lecture Analyses & Processing Jobs
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. LECTURE ANALYSES
-- ============================================
-- Stores the structured AI-generated analysis for each lecture.
-- One row per lecture (idempotent — upserted on retry).

create table public.lecture_analyses (
  id               uuid primary key default gen_random_uuid(),
  lecture_id       uuid not null references public.lectures(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Summary mode used to generate this analysis
  summary_mode     text not null default 'standard',

  -- Structured AI output (JSONB for flexible schema)
  overview         text not null default '',
  main_topics      jsonb not null default '[]',       -- ["topic1", "topic2"]
  key_takeaways    jsonb not null default '[]',       -- ["takeaway1", "takeaway2"]
  definitions      jsonb not null default '[]',       -- [{ term, definition, context }]
  concepts         jsonb not null default '[]',       -- [{ name, explanation, source }]
  examples         jsonb not null default '[]',       -- [{ title, description, source }]
  processes        jsonb not null default '[]',       -- [{ title, steps: ["step1", ...] }]
  formulas         jsonb not null default '[]',       -- [{ name, formula, context }]
  distinctions     jsonb not null default '[]',       -- [{ title, description }]
  lecturer_emphasis jsonb not null default '[]',      -- [{ point, reason }]

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.lecture_analyses is 'AI-generated structured analysis of lectures';
comment on column public.lecture_analyses.summary_mode is 'short | standard | detailed';
comment on column public.lecture_analyses.overview is 'Concise overview paragraph';
comment on column public.lecture_analyses.main_topics is 'JSON array of major topic strings';
comment on column public.lecture_analyses.key_takeaways is 'JSON array of important point strings';
comment on column public.lecture_analyses.definitions is 'JSON array of { term, definition, context }';
comment on column public.lecture_analyses.concepts is 'JSON array of { name, explanation, source: lecture|ai }';
comment on column public.lecture_analyses.examples is 'JSON array of { title, description, source: lecture|ai }';
comment on column public.lecture_analyses.processes is 'JSON array of { title, steps: [] }';
comment on column public.lecture_analyses.formulas is 'JSON array of { name, formula, context }';
comment on column public.lecture_analyses.distinctions is 'JSON array of { title, description }';
comment on column public.lecture_analyses.lecturer_emphasis is 'JSON array of { point, reason }';

-- Unique constraint: one analysis per lecture per summary_mode (idempotent upsert)
create unique index idx_lecture_analyses_lecture_mode
  on public.lecture_analyses(lecture_id, summary_mode);

-- Index for user lookups
create index idx_lecture_analyses_user_id on public.lecture_analyses(user_id);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.lecture_analyses
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.lecture_analyses enable row level security;

create policy "Users can view own analyses"
  on public.lecture_analyses for select
  using (auth.uid() = user_id);

create policy "Users can create own analyses"
  on public.lecture_analyses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own analyses"
  on public.lecture_analyses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own analyses"
  on public.lecture_analyses for delete
  using (auth.uid() = user_id);

-- ============================================
-- 2. PROCESSING JOBS
-- ============================================
-- Tracks the pipeline state for each lecture processing request.
-- Enables idempotent retries without duplicating work.

create type public.processing_status as enum (
  'pending',
  'transcribing',
  'analyzing',
  'completed',
  'failed'
);

create table public.processing_jobs (
  id               uuid primary key default gen_random_uuid(),
  lecture_id       uuid not null references public.lectures(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  status           public.processing_status not null default 'pending',
  summary_mode     text not null default 'standard',
  error_message    text,
  started_at       timestamptz,
  completed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.processing_jobs is 'Tracks AI processing pipeline state per lecture';

-- Index for finding active jobs per lecture
create index idx_processing_jobs_lecture_id on public.processing_jobs(lecture_id);
create index idx_processing_jobs_user_id on public.processing_jobs(user_id);
create index idx_processing_jobs_status on public.processing_jobs(status);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.processing_jobs
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.processing_jobs enable row level security;

create policy "Users can view own jobs"
  on public.processing_jobs for select
  using (auth.uid() = user_id);

create policy "Users can create own jobs"
  on public.processing_jobs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own jobs"
  on public.processing_jobs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own jobs"
  on public.processing_jobs for delete
  using (auth.uid() = user_id);
