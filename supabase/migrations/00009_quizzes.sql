-- ============================================
-- ClassMate AI — Quizzes
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. QUIZZES
-- ============================================
-- Stores quiz attempts and their configuration.

create table public.quizzes (
  id               uuid primary key default gen_random_uuid(),
  lecture_id       uuid not null references public.lectures(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Configuration
  difficulty       text not null default 'medium',   -- easy | medium | hard | mixed
  question_count   integer not null default 10,
  question_type    text not null default 'multiple_choice',  -- multiple_choice (expandable later)

  -- Results
  score            integer,           -- number correct (null until completed)
  total_questions  integer not null default 0,
  status           text not null default 'pending',  -- pending | in_progress | completed

  started_at       timestamptz,
  completed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.quizzes is 'Practice quiz attempts for lectures';
comment on column public.quizzes.difficulty is 'Quiz difficulty: easy, medium, hard, mixed';
comment on column public.quizzes.score is 'Number of correct answers (null until completed)';
comment on column public.quizzes.status is 'pending | in_progress | completed';

-- Indexes
create index idx_quizzes_lecture_id on public.quizzes(lecture_id);
create index idx_quizzes_user_id on public.quizzes(user_id);
create index idx_quizzes_status on public.quizzes(status);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.quizzes
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.quizzes enable row level security;

create policy "Users can view own quizzes"
  on public.quizzes for select
  using (auth.uid() = user_id);

create policy "Users can create own quizzes"
  on public.quizzes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own quizzes"
  on public.quizzes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own quizzes"
  on public.quizzes for delete
  using (auth.uid() = user_id);

-- ============================================
-- 2. QUIZ QUESTIONS
-- ============================================
-- Individual questions within a quiz.

create table public.quiz_questions (
  id               uuid primary key default gen_random_uuid(),
  quiz_id          uuid not null references public.quizzes(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- Question content
  question         text not null,
  options          jsonb not null default '[]',      -- ["option A", "option B", "option C", "option D"]
  correct_index    integer not null,                 -- 0-based index into options array
  explanation      text not null default '',
  category         text not null default 'concept',  -- concept | definition | formula | process | fact | relationship

  -- Answer tracking
  selected_index   integer,                          -- null if unanswered
  is_correct       boolean,                          -- null if unanswered

  sort_order       integer not null default 0,

  created_at       timestamptz not null default now()
);

comment on table public.quiz_questions is 'Individual questions within a quiz';
comment on column public.quiz_questions.correct_index is '0-based index of correct answer in options array';
comment on column public.quiz_questions.selected_index is 'User selected answer index (null if unanswered)';
comment on column public.quiz_questions.options is 'JSON array of answer option strings';

-- Indexes
create index idx_quiz_questions_quiz_id on public.quiz_questions(quiz_id);
create index idx_quiz_questions_user_id on public.quiz_questions(user_id);

-- RLS
alter table public.quiz_questions enable row level security;

create policy "Users can view own quiz questions"
  on public.quiz_questions for select
  using (auth.uid() = user_id);

create policy "Users can create own quiz questions"
  on public.quiz_questions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own quiz questions"
  on public.quiz_questions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own quiz questions"
  on public.quiz_questions for delete
  using (auth.uid() = user_id);
