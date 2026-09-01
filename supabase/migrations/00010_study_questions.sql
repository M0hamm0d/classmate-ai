-- ============================================
-- ClassMate AI — Study Questions (Saved Practice)
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. STUDY QUESTIONS
-- ============================================
-- Saved exam practice questions students keep for review.

create table public.study_questions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Source lectures (array — can span multiple lectures)
  lecture_ids      jsonb not null default '[]',   -- ["uuid1", "uuid2"]
  lecture_names    jsonb not null default '[]',   -- ["Lecture 1", "Lecture 2"]

  -- Question content
  question_type    text not null default 'multiple_choice',  -- multiple_choice | short_answer | theory
  question         text not null,
  options          jsonb,                        -- null for short_answer/theory, array for MC
  correct_answer   text not null default '',     -- MC: letter/index, SA: answer text, theory: model answer
  explanation      text not null default '',
  category         text not null default 'concept',
  difficulty       text not null default 'medium',

  -- Metadata
  is_starred       boolean not null default false,
  times_reviewed   integer not null default 0,
  last_reviewed_at timestamptz,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.study_questions is 'Saved AI-generated exam practice questions';
comment on column public.study_questions.question_type is 'multiple_choice | short_answer | theory';
comment on column public.study_questions.correct_answer is 'MC: correct option letter, SA: answer text, theory: model answer';
comment on column public.study_questions.lecture_ids is 'JSON array of lecture UUIDs this question spans';

-- Indexes
create index idx_study_questions_user_id on public.study_questions(user_id);
create index idx_study_questions_question_type on public.study_questions(question_type);
create index idx_study_questions_difficulty on public.study_questions(difficulty);
create index idx_study_questions_is_starred on public.study_questions(is_starred);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.study_questions
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.study_questions enable row level security;

create policy "Users can view own study questions"
  on public.study_questions for select
  using (auth.uid() = user_id);

create policy "Users can create own study questions"
  on public.study_questions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own study questions"
  on public.study_questions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own study questions"
  on public.study_questions for delete
  using (auth.uid() = user_id);
