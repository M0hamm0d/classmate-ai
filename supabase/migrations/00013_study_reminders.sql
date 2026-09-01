-- ============================================
-- ClassMate AI — Study Reminders
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. REMINDER PREFERENCES
-- ============================================
-- Controls what reminders a student receives and how.

create table public.reminder_preferences (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade unique,

  -- Reminder types (what to remind about)
  lecture_review       boolean not null default true,
  quiz_completion      boolean not null default true,
  flashcard_review     boolean not null default true,
  study_session        boolean not null default true,

  -- Timing preferences
  quiet_hours_start    text not null default '22:00',  -- "HH:MM" format
  quiet_hours_end      text not null default '08:00',  -- "HH:MM" format
  reminder_days_before integer not null default 1,     -- days before exam to start reminders

  -- Delivery preferences
  browser_notifications boolean not null default false, -- requires user permission
  in_app_notifications  boolean not null default true,  -- show in app
  email_notifications   boolean not null default false,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.reminder_preferences is 'Student reminder notification preferences';
comment on column public.reminder_preferences.quiet_hours_start is 'Do not send notifications before this time (HH:MM)';
comment on column public.reminder_preferences.quiet_hours_end is 'Do not send notifications after this time (HH:MM)';
comment on column public.reminder_preferences.reminder_days_before is 'Start sending exam reminders this many days before the exam';

-- ============================================
-- 2. STUDY REMINDERS
-- ============================================
-- Individual reminder instances that surface to the student.

create table public.study_reminders (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,

  -- What the reminder is about
  reminder_type    text not null,    -- lecture_review | quiz_completion | flashcard_review | study_session
  title            text not null,
  description      text not null default '',

  -- Source reference (what triggered this)
  source_id        uuid,             -- lecture_id, quiz_id, flashcard lecture_id, or plan item id
  source_type      text,             -- lecture | quiz | flashcard | study_plan

  -- Scheduling
  scheduled_for    timestamptz not null,
  is_dismissed     boolean not null default false,
  is_completed     boolean not null default false,
  dismissed_at     timestamptz,
  completed_at     timestamptz,

  -- Action
  action_route     text,             -- "/lectures/uuid", "/study", etc.

  created_at       timestamptz not null default now()
);

comment on table public.study_reminders is 'Individual reminder instances for study activities';
comment on column public.study_reminders.reminder_type is 'lecture_review | quiz_completion | flashcard_review | study_session';

-- Indexes
create index idx_reminder_preferences_user_id on public.reminder_preferences(user_id);
create index idx_study_reminders_user_id on public.study_reminders(user_id);
create index idx_study_reminders_scheduled_for on public.study_reminders(scheduled_for);
create index idx_study_reminders_type on public.study_reminders(reminder_type);
create index idx_study_reminders_dismissed on public.study_reminders(is_dismissed);

-- Updated_at trigger for preferences
create trigger set_updated_at
  before update on public.reminder_preferences
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.reminder_preferences enable row level security;
alter table public.study_reminders enable row level security;

create policy "Users can view own reminder preferences"
  on public.reminder_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own reminder preferences"
  on public.reminder_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own reminder preferences"
  on public.reminder_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can view own study reminders"
  on public.study_reminders for select
  using (auth.uid() = user_id);

create policy "Users can create own study reminders"
  on public.study_reminders for insert
  with check (auth.uid() = user_id);

create policy "Users can update own study reminders"
  on public.study_reminders for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own study reminders"
  on public.study_reminders for delete
  using (auth.uid() = user_id);
